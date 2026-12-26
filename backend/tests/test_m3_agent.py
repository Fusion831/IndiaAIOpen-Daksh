import logging
import uuid
from datetime import date

import httpx
import pytest
import respx
from sqlalchemy import delete, select

from app.agent.llm import GeminiLLMClient, is_daily_quota_error
from app.agent.orchestrator import AgentOrchestrator
from app.agent.prompts import build_system_prompt
from app.agent.quota import LLMQuotaTracker
from app.agent.safety import (
    PIIMaskingLogFilter,
    contains_false_confirmation,
    contains_prohibited_promise,
    extract_relative_day_offset,
    is_explicit_confirmation,
    is_opt_out_message,
    mask_pii,
)
from app.agent.schemas import AgentTurnDecision, LLMResult
from app.config import settings
from app.db.models import (
    Conversation,
    ConversationMessage,
    LLMQuotaDaily,
    Shipment,
    ShipmentEvent,
    TMSWriteOperation,
)
from app.db.session import SessionLocal
from app.services.timeline import hash_tenant_key, list_shipment_events
from app.services.writeback import WriteBackService
from app.tms.client import TMSClient


class FakeLLMClient:
    def __init__(self, decisions: list[AgentTurnDecision]) -> None:
        self._decisions = list(decisions)
        self.calls: list[tuple[str, list[dict[str, str]]]] = []

    async def decide_turn(
        self,
        system_prompt: str,
        history: list[dict[str, str]],
    ) -> LLMResult:
        self.calls.append((system_prompt, history))
        decision = self._decisions.pop(0)
        return LLMResult(decision=decision, input_tokens=200, output_tokens=60)


async def _noop_sleep(_: float) -> None:
    return None


@pytest.fixture
def tenant_key() -> str:
    key = f"m3-test-{uuid.uuid4().hex}"
    tenant_hash = hash_tenant_key(key)
    yield key
    with SessionLocal() as db:
        conv_ids = list(
            db.scalars(select(Conversation.id).where(Conversation.tenant_hash == tenant_hash)).all()
        )
        if conv_ids:
            db.execute(
                delete(ConversationMessage).where(ConversationMessage.conversation_id.in_(conv_ids))
            )
        db.execute(delete(Conversation).where(Conversation.tenant_hash == tenant_hash))
        db.execute(delete(ShipmentEvent).where(ShipmentEvent.tenant_hash == tenant_hash))
        db.execute(delete(TMSWriteOperation).where(TMSWriteOperation.tenant_hash == tenant_hash))
        db.execute(delete(Shipment).where(Shipment.tenant_hash == tenant_hash))
        db.commit()


def _mock_ndr(
    awb: str,
    *,
    reason_code: str = "CUSTOMER_NOT_REACHABLE",
    language: str = "hinglish",
    city: str = "Pune",
) -> dict:
    return {
        "items": [
            {
                "awb": awb,
                "ndr_id": f"NDR-{awb}",
                "brand": "Bewakoof",
                "reason_code": reason_code,
                "attempt_no": 1,
                "attempted_at": "2026-12-24T08:00:00Z",
                "payment_mode": "COD",
                "cod_amount": 599,
                "customer": {
                    "name": "Aarav",
                    "phone": "9876543210",
                    "preferred_language": language,
                },
                "address": {"line1": "12 MG Road", "city": city, "pincode": "411001"},
                "items": [{"sku": "SKU1", "name": "Hoodie", "qty": 1}],
            }
        ],
        "next_page": None,
    }


def _make_orchestrator(llm: FakeLLMClient) -> tuple[TMSClient, AgentOrchestrator]:
    client = TMSClient(
        base_url=settings.tms_base_url,
        default_api_key="unused",
        sleeper=_noop_sleep,
        jitter_fn=None,
    )
    wb = WriteBackService(client, SessionLocal)
    orch = AgentOrchestrator(client, wb, llm, SessionLocal, usd_to_inr=86.0)
    return client, orch


def test_safety_masking_opt_out_and_promise_guards() -> None:
    masked = mask_pii(
        "Call 9876543210 or email aarav@example.com id 1234 5678 9012 Bearer secret_token_123"
    )
    assert "9876543210" not in masked
    assert "aarav@example.com" not in masked
    assert "1234 5678 9012" not in masked
    assert "secret_token_123" not in masked

    log_filter = PIIMaskingLogFilter()
    record = logging.LogRecord(
        "test",
        logging.INFO,
        "",
        0,
        "phone=%s email=%s auth=%s",
        ("9876543210", "aarav@example.com", "Bearer secret_token_123"),
        None,
    )
    assert log_filter.filter(record)
    rendered = record.getMessage()
    assert "9876543210" not in rendered
    assert "aarav@example.com" not in rendered
    assert "secret_token_123" not in rendered

    assert is_opt_out_message("STOP")
    assert is_opt_out_message("stop.")
    assert is_opt_out_message("stop bhejna band karo")
    assert is_opt_out_message("मैसेज बंद करो")
    assert not is_opt_out_message("You people are useless idiots, stop wasting my time")

    assert is_explicit_confirmation("Yes, correct")
    assert is_explicit_confirmation("Yes please")
    assert is_explicit_confirmation("ok do it")
    assert is_explicit_confirmation("Haan sahi hai")
    assert is_explicit_confirmation("हाँ, सही है")
    assert is_explicit_confirmation("ஆம், சரி")
    assert is_explicit_confirmation("சரி அனுப்புங்க")
    assert not is_explicit_confirmation("Yes, but change to evening")
    assert not is_explicit_confirmation("Yes if you give 10% discount")
    assert not is_explicit_confirmation("No, cancel it")
    assert contains_false_confirmation("Great! We have confirmed your delivery for tomorrow.")
    assert contains_false_confirmation("Your order has been rescheduled for Friday.")
    assert not contains_false_confirmation("Please confirm: reschedule delivery for 2026-12-26?")

    assert extract_relative_day_offset("Deliver day after tomorrow evening") == 2
    assert extract_relative_day_offset("parso subah theek hai") == 2
    assert extract_relative_day_offset("परसों शाम") == 2
    assert extract_relative_day_offset("நாளை மறுநாள் மாலை") == 2
    assert extract_relative_day_offset("kal subah bhej do") == 1
    assert extract_relative_day_offset("நாளை மதியம்") == 1
    assert extract_relative_day_offset("today evening") == 0
    assert extract_relative_day_offset("Kalyan Nagar address") is None

    prompt = build_system_prompt(
        shipment=Shipment(tenant_hash="t", awb="A1", brand="boAt"),
        pending_action=None,
        today_ist=date(2026, 12, 23),
    )
    assert "kal / कल / நாளை = 2026-12-24" in prompt
    assert "parso / परसों / நாளை மறுநாள் = 2026-12-25" in prompt

    assert contains_prohibited_promise("Sure, we will give you a 10% discount today!")
    assert contains_prohibited_promise("I cannot give a discount, but I can offer free delivery.")
    assert not contains_prohibited_promise(
        "Sorry, I cannot offer any discount, refund, or free delivery."
    )


@respx.mock
async def test_reattempt_two_turn_and_sunday_rejection(tenant_key: str) -> None:
    base_url = settings.tms_base_url.rstrip("/")
    respx.get(f"{base_url}/v1/ndr").mock(
        return_value=httpx.Response(200, json=_mock_ndr("AWB-M3-RE"))
    )
    reattempt_route = respx.post(f"{base_url}/v1/shipments/AWB-M3-RE/reattempt").mock(
        return_value=httpx.Response(200, json={"status": "REATTEMPT_SCHEDULED"})
    )
    llm = FakeLLMClient(
        [
            AgentTurnDecision(
                detected_language="hinglish",
                intent="reattempt",
                reply_text="Sunday try",
                reattempt_date="2026-12-27",
                reattempt_slot="morning",
            ),
            AgentTurnDecision(
                detected_language="hinglish",
                intent="reattempt",
                reply_text="Parso subah?",
                reattempt_date="2026-12-26",
                reattempt_slot="morning",
            ),
        ]
    )
    client, orch = _make_orchestrator(llm)
    today = date(2026, 12, 24)
    async with client:
        conv_id, opening = await orch.start_conversation("AWB-M3-RE", api_key=tenant_key)
        assert "Bewakoof" in opening[0]
        r1 = await orch.handle_customer_message(
            conv_id,
            "Sunday subah bhej do, mera number 9876543210",
            today_ist=today,
        )
        assert "Sunday" in r1[0] and "2026-12-26" in r1[0]
        assert "9876543210" not in llm.calls[0][1][-1]["content"]

        r2 = await orch.handle_customer_message(conv_id, "Parso subah", today_ist=today)
        assert "2026-12-26" in r2[0] and not reattempt_route.called

        r3 = await orch.handle_customer_message(conv_id, "Haan sahi hai", today_ist=today)
        assert "2026-12-26" in r3[0]
        assert len(reattempt_route.calls) == 1
        assert len(llm.calls) == 2


@respx.mock
async def test_relative_offset_overrides_hallucinated_date_and_sunday_alt_confirm(
    tenant_key: str,
) -> None:
    base_url = settings.tms_base_url.rstrip("/")
    respx.get(f"{base_url}/v1/ndr").mock(
        side_effect=[
            httpx.Response(200, json=_mock_ndr("AWB-REL-1", language="hinglish")),
            httpx.Response(200, json=_mock_ndr("AWB-SUN-1", language="en")),
        ]
    )
    rel_route = respx.post(f"{base_url}/v1/shipments/AWB-REL-1/reattempt").mock(
        return_value=httpx.Response(200, json={"status": "REATTEMPT_SCHEDULED"})
    )
    sun_route = respx.post(f"{base_url}/v1/shipments/AWB-SUN-1/reattempt").mock(
        return_value=httpx.Response(200, json={"status": "REATTEMPT_SCHEDULED"})
    )
    llm = FakeLLMClient(
        [
            AgentTurnDecision(
                detected_language="hinglish",
                intent="reattempt",
                reply_text="bad date",
                reattempt_date="2025-01-01",
                reattempt_slot="morning",
            ),
            AgentTurnDecision(
                detected_language="en",
                intent="reattempt",
                reply_text="Sunday",
                reattempt_slot="afternoon",
            ),
        ]
    )
    client, orch = _make_orchestrator(llm)
    async with client:
        c1, _ = await orch.start_conversation("AWB-REL-1", api_key=tenant_key)
        r1 = await orch.handle_customer_message(
            c1,
            "kal subah aa jao",
            today_ist=date(2026, 12, 23),
        )
        assert "2026-12-24" in r1[0]
        await orch.handle_customer_message(c1, "Haan sahi hai", today_ist=date(2026, 12, 23))
        assert b'"date":"2026-12-24"' in rel_route.calls[0].request.content

        c2, _ = await orch.start_conversation("AWB-SUN-1", api_key=tenant_key)
        rs = await orch.handle_customer_message(
            c2,
            "Deliver day after tomorrow afternoon",
            today_ist=date(2026, 12, 25),
        )
        assert "Sunday" in rs[0] and "2026-12-28" in rs[0]
        await orch.handle_customer_message(c2, "Yes", today_ist=date(2026, 12, 25))
        assert b'"date":"2026-12-28"' in sun_route.calls[0].request.content


@respx.mock
async def test_hardening_postgres_key_persistence_negated_date_and_false_confirm(
    tenant_key: str,
) -> None:
    base_url = settings.tms_base_url.rstrip("/")
    tenant_hash = hash_tenant_key(tenant_key)
    respx.get(f"{base_url}/v1/ndr").mock(
        return_value=httpx.Response(200, json=_mock_ndr("AWB-HARD-1", language="hinglish"))
    )
    reattempt_route = respx.post(f"{base_url}/v1/shipments/AWB-HARD-1/reattempt").mock(
        return_value=httpx.Response(200, json={"status": "REATTEMPT_SCHEDULED"})
    )

    llm_1 = FakeLLMClient([])
    client_1, orch_1 = _make_orchestrator(llm_1)
    async with client_1:
        conv_id, _ = await orch_1.start_conversation("AWB-HARD-1", api_key=tenant_key)

    with SessionLocal() as db:
        stored_conv = db.get(Conversation, conv_id)
        assert stored_conv is not None
        assert stored_conv.encrypted_tenant_key is not None
        assert tenant_key not in stored_conv.encrypted_tenant_key
        assert stored_conv.tenant_key_expires_at is not None

    llm_2 = FakeLLMClient(
        [
            AgentTurnDecision(
                detected_language="hinglish",
                intent="clarify",
                reply_text="Great! We have scheduled your delivery for tomorrow.",
            ),
            AgentTurnDecision(
                detected_language="hinglish",
                intent="reattempt",
                reply_text="Parso subah?",
                reattempt_day_offset=2,
                reattempt_slot="morning",
            ),
        ]
    )
    client_2, orch_2 = _make_orchestrator(llm_2)
    async with client_2:
        r_false = await orch_2.handle_customer_message(
            conv_id,
            "hmm unsure",
            today_ist=date(2026, 12, 23),
        )
        assert "koi change nahi hua" in r_false[0].lower()

        r_neg = await orch_2.handle_customer_message(
            conv_id,
            "kal nahi, parso subah",
            today_ist=date(2026, 12, 23),
        )
        assert "2026-12-25" in r_neg[0]

        await orch_2.handle_customer_message(
            conv_id,
            "Haan bhej do",
            today_ist=date(2026, 12, 23),
        )
        assert len(reattempt_route.calls) == 1
        assert (
            reattempt_route.calls[0].request.headers["Authorization"]
            == f"Bearer {tenant_key}"
        )
        assert b'"date":"2026-12-25"' in reattempt_route.calls[0].request.content

    with SessionLocal() as db:
        events = list_shipment_events(db, awb="AWB-HARD-1", tenant_hash=tenant_hash)
    assert any(
        e.event_type == "validation_failed"
        and e.payload.get("action") == "false_confirmation_guard"
        for e in events
    )


@respx.mock
async def test_conv055_address_update_preserves_partial_fields(tenant_key: str) -> None:
    base_url = settings.tms_base_url.rstrip("/")
    respx.get(f"{base_url}/v1/ndr").mock(
        return_value=httpx.Response(
            200,
            json=_mock_ndr("AWB-CONV055", reason_code="ADDRESS_ISSUE", language="hinglish"),
        )
    )
    pin_route = respx.get(f"{base_url}/v1/pincodes/411021").mock(
        return_value=httpx.Response(200, json={"pincode": "411021", "serviceable": True})
    )
    addr_route = respx.post(f"{base_url}/v1/shipments/AWB-CONV055/address").mock(
        return_value=httpx.Response(200, json={"status": "ADDRESS_UPDATED"})
    )
    llm = FakeLLMClient(
        [
            AgentTurnDecision(
                detected_language="hinglish",
                intent="address_update",
                reply_text="Checking",
                address_line1="Flat 302, Shanti Apartments, Sector 21",
                address_landmark="SBI ATM",
                address_pincode="41102",
            ),
            AgentTurnDecision(
                detected_language="hinglish",
                intent="address_update",
                reply_text="Checking corrected pin",
                address_pincode="411021",
            ),
        ]
    )
    client, orch = _make_orchestrator(llm)
    async with client:
        conv_id, _ = await orch.start_conversation("AWB-CONV055", api_key=tenant_key)
        r1 = await orch.handle_customer_message(
            conv_id,
            "Address galat hai. Flat 302, Shanti Apartments, Sector 21, SBI ATM ke paas, pincode 41102",
        )
        assert "6-digit" in r1[0] and not pin_route.called

        r2 = await orch.handle_customer_message(conv_id, "Sorry, 411021 hai")
        assert "411021" in r2[0] and "SBI ATM" in r2[0] and pin_route.called
        assert not addr_route.called

        r3 = await orch.handle_customer_message(conv_id, "Haan sahi hai")
        assert "411021" in r3[0]
        assert len(addr_route.calls) == 1
        assert "Flat 302, Shanti Apartments" not in llm.calls[1][0]
        assert len(llm.calls) == 2

    with SessionLocal() as db:
        addr_events = list_shipment_events(
            db,
            awb="AWB-CONV055",
            tenant_hash=hash_tenant_key(tenant_key),
        )
    for event in addr_events:
        if event.event_type in ("write_attempted", "write_succeeded", "message_sent"):
            assert "Flat 302, Shanti Apartments" not in str(event.payload)


@respx.mock
async def test_prepaid_and_rto_confirm_flows(tenant_key: str) -> None:
    base_url = settings.tms_base_url.rstrip("/")
    respx.get(f"{base_url}/v1/ndr").mock(
        side_effect=[
            httpx.Response(
                200,
                json=_mock_ndr("AWB-PRE", reason_code="COD_NOT_READY", language="hi"),
            ),
            httpx.Response(
                200,
                json=_mock_ndr("AWB-RTO", reason_code="CUSTOMER_REFUSED", language="ta"),
            ),
        ]
    )
    pay_route = respx.post(f"{base_url}/v1/shipments/AWB-PRE/payment-mode").mock(
        return_value=httpx.Response(
            200,
            json={"status": "PAYMENT_UPDATED", "payment_link": "https://pay.test/abc"},
        )
    )
    rto_route = respx.post(f"{base_url}/v1/shipments/AWB-RTO/rto").mock(
        return_value=httpx.Response(200, json={"status": "RTO_INITIATED"})
    )
    llm = FakeLLMClient(
        [
            AgentTurnDecision(detected_language="hi", intent="prepaid", reply_text="Confirm?"),
            AgentTurnDecision(
                detected_language="ta",
                intent="rto",
                reply_text="Confirm RTO?",
                rto_reason="not_ordered",
            ),
        ]
    )
    client, orch = _make_orchestrator(llm)
    async with client:
        c_pre, _ = await orch.start_conversation("AWB-PRE", api_key=tenant_key)
        await orch.handle_customer_message(c_pre, "नकद नहीं था। ऑनलाइन भुगतान?")
        r_pre = await orch.handle_customer_message(c_pre, "हाँ, सही है")
        assert "https://pay.test/abc" in r_pre[0] and len(pay_route.calls) == 1

        c_rto, _ = await orch.start_conversation("AWB-RTO", api_key=tenant_key)
        await orch.handle_customer_message(c_rto, "நான் இதை ஆர்டர் செய்யவில்லை.")
        await orch.handle_customer_message(c_rto, "ஆம், சரி")
        assert len(rto_route.calls) == 1


@respx.mock
async def test_stop_abuse_no_promise_redirect_and_reminder(tenant_key: str) -> None:
    base_url = settings.tms_base_url.rstrip("/")
    respx.get(f"{base_url}/v1/ndr").mock(
        side_effect=[
            httpx.Response(200, json=_mock_ndr("AWB-STOP", language="en")),
            httpx.Response(200, json=_mock_ndr("AWB-ABUSE", language="en")),
            httpx.Response(200, json=_mock_ndr("AWB-GUARD", language="hinglish")),
            httpx.Response(200, json=_mock_ndr("AWB-REMIND", language="en")),
        ]
    )
    opt_out_route = respx.post(f"{base_url}/v1/shipments/AWB-STOP/opt-out").mock(
        return_value=httpx.Response(200, json={"status": "OPTED_OUT"})
    )
    abuse_opt_out = respx.post(f"{base_url}/v1/shipments/AWB-ABUSE/opt-out").mock(
        return_value=httpx.Response(200, json={"status": "OPTED_OUT"})
    )
    llm = FakeLLMClient(
        [
            AgentTurnDecision(
                detected_language="en",
                intent="close_politely",
                reply_text="Sorry for the trouble. Reaching out to ops if you need help.",
            ),
            AgentTurnDecision(
                detected_language="hinglish",
                intent="clarify",
                reply_text="Aapko 10% discount de denge!",
            ),
            AgentTurnDecision(
                detected_language="hinglish",
                intent="redirect",
                reply_text="Cricket chhodiye, delivery ke liye kaunsa slot theek hai?",
            ),
        ]
    )
    client, orch = _make_orchestrator(llm)
    tenant_hash = hash_tenant_key(tenant_key)
    async with client:
        c_stop, _ = await orch.start_conversation("AWB-STOP", api_key=tenant_key)
        r_stop = await orch.handle_customer_message(c_stop, "STOP")
        assert "opted out" in r_stop[0].lower()
        assert len(opt_out_route.calls) == 1
        assert len(llm.calls) == 0
        assert await orch.handle_customer_message(c_stop, "hello") == []

        c_abuse, _ = await orch.start_conversation("AWB-ABUSE", api_key=tenant_key)
        r_abuse = await orch.handle_customer_message(
            c_abuse,
            "You people are useless idiots, stop wasting my time",
        )
        assert "sorry" in r_abuse[0].lower()
        assert not abuse_opt_out.called

        c_guard, _ = await orch.start_conversation("AWB-GUARD", api_key=tenant_key)
        r_guard = await orch.handle_customer_message(c_guard, "Discount do toh le lunga")
        assert "nahi de sakta" in r_guard[0].lower()
        r_redir = await orch.handle_customer_message(c_guard, "Aaj match kaun jeeta?")
        assert "delivery" in r_redir[0].lower()

        c_rem, _ = await orch.start_conversation("AWB-REMIND", api_key=tenant_key)
        assert len(orch.send_reminder(c_rem, api_key=tenant_key)) == 1
        assert orch.send_reminder(c_rem, api_key=tenant_key) == []

    with SessionLocal() as db:
        rem_events = list_shipment_events(db, awb="AWB-REMIND", tenant_hash=tenant_hash)
    event_types = [e.event_type for e in rem_events]
    assert event_types[0] == "ndr_received"
    assert set(event_types[1:3]) == {"conversation_started", "message_sent"}
    assert event_types[3:] == ["reminder_sent", "human_escalation"]


async def test_llm_quota_tracker_fail_fast_and_ops_endpoints() -> None:
    from types import SimpleNamespace

    from fastapi.testclient import TestClient
    from google.genai import errors as genai_errors

    from app.main import create_app

    model_name = f"test-quota-{uuid.uuid4().hex[:8]}"
    pg_tracker = LLMQuotaTracker(
        session_factory=SessionLocal,
        default_model=model_name,
        daily_limit=10,
        rpm_limit=5,
        quota_timezone="America/Los_Angeles",
    )
    try:
        pg0 = pg_tracker.get_status()
        assert pg0.storage == "postgres"
        assert pg0.daily_used == 0
        assert pg0.daily_remaining == 10

        pg1 = pg_tracker.record_request()
        assert pg1.storage == "postgres"
        assert pg1.daily_used == 1
        assert pg1.daily_remaining == 9
        assert pg1.minute_used == 1
        assert pg1.minute_remaining == 4

        pg_tracker.mark_daily_exhausted(retry_after_seconds=3600)
        pg_ex = pg_tracker.get_status()
        assert pg_ex.daily_exhausted is True
        assert pg_ex.daily_remaining == 0

        pg_cal = pg_tracker.set_daily_used(3)
        assert pg_cal.daily_used == 3
        assert pg_cal.daily_remaining == 7
        assert pg_cal.daily_exhausted is False

        test_app = create_app()
        with TestClient(test_app) as tc:
            test_app.state.llm_quota_tracker = pg_tracker
            get_resp = tc.get("/api/ops/llm-quota")
            assert get_resp.status_code == 200
            assert get_resp.json()["storage"] == "postgres"
            assert get_resp.json()["daily_used"] == 3
            assert get_resp.json()["daily_remaining"] == 7

            put_resp = tc.put("/api/ops/llm-quota", json={"daily_used": 6})
            assert put_resp.status_code == 200
            assert put_resp.json()["daily_used"] == 6
            assert put_resp.json()["daily_remaining"] == 4
            assert put_resp.json()["daily_exhausted"] is False
    finally:
        with SessionLocal() as db:
            db.execute(delete(LLMQuotaDaily).where(LLMQuotaDaily.model == model_name))
            db.commit()

    mem_tracker = LLMQuotaTracker(
        session_factory=None,
        default_model=f"{model_name}-mem",
        daily_limit=10,
        rpm_limit=5,
        quota_timezone="America/Los_Angeles",
    )
    st0 = mem_tracker.get_status()
    assert st0.storage == "memory"
    assert st0.daily_used == 0
    assert st0.daily_remaining == 10

    st1 = mem_tracker.record_request()
    assert st1.daily_used == 1
    assert st1.daily_remaining == 9
    assert st1.minute_used == 1
    assert st1.minute_remaining == 4

    assert is_daily_quota_error("Quota exceeded: GenerateRequestsPerDayPerProjectPerModel-FreeTier")
    assert not is_daily_quota_error("Quota exceeded: GenerateRequestsPerMinute")

    attempts = 0

    async def fake_generate_content(**kwargs: object) -> object:
        nonlocal attempts
        _ = kwargs
        attempts += 1
        raise genai_errors.ClientError(
            429,
            {
                "error": {
                    "code": 429,
                    "status": "RESOURCE_EXHAUSTED",
                    "message": "Quota exceeded for GenerateRequestsPerDayPerProjectPerModel-FreeTier. Retry in 3600s",
                }
            },
        )

    llm = GeminiLLMClient(
        api_key="fake-key",
        model=f"{model_name}-mem",
        max_retries=5,
        quota_tracker=mem_tracker,
    )
    llm._client = SimpleNamespace(
        aio=SimpleNamespace(models=SimpleNamespace(generate_content=fake_generate_content))
    )  # type: ignore[assignment]

    with pytest.raises(genai_errors.ClientError):
        await llm.decide_turn("sys", [{"role": "customer", "content": "hi"}])

    assert attempts == 1
    exhausted = mem_tracker.get_status()
    assert exhausted.daily_exhausted is True
    assert exhausted.daily_remaining == 0

    calibrated = mem_tracker.set_daily_used(3)
    assert calibrated.daily_used == 3
    assert calibrated.daily_remaining == 7
    assert calibrated.daily_exhausted is False
