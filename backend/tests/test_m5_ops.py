import uuid
from datetime import date, timedelta

import httpx
import pytest
import respx
from fastapi.testclient import TestClient
from sqlalchemy import delete, select

from app.agent.schemas import AgentTurnDecision, LLMResult
from app.config import settings
from app.db.models import (
    Conversation,
    ConversationMessage,
    EvalResolvedTicket,
    Shipment,
    ShipmentEvent,
    TMSWriteOperation,
)
from app.db.session import SessionLocal
from app.main import create_app
from app.services.timeline import hash_tenant_key


class StubLLM:
    def __init__(self, decisions: list[AgentTurnDecision]) -> None:
        self._decisions = list(decisions)

    async def decide_turn(
        self,
        system_prompt: str,
        history: list[dict[str, str]],
    ) -> LLMResult:
        _ = (system_prompt, history)
        return LLMResult(decision=self._decisions.pop(0), input_tokens=150, output_tokens=40)


def _valid_date() -> str:
    candidate = date.today() + timedelta(days=1)
    if candidate.weekday() == 6:
        candidate += timedelta(days=1)
    return candidate.isoformat()


@pytest.fixture
def tenant_key() -> str:
    key = f"m5-test-{uuid.uuid4().hex}"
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


@respx.mock
def test_m5_ops_console_full_workflow(tenant_key: str) -> None:
    base_url = settings.tms_base_url.rstrip("/")
    target_date = _valid_date()
    headers = {"X-TMS-API-Key": tenant_key}

    respx.get(f"{base_url}/v1/ndr").mock(
        side_effect=[
            httpx.Response(
                200,
                json={
                    "items": [
                        {
                            "awb": "AWB-OPS-1",
                            "ndr_id": "NDR-OPS-1",
                            "brand": "Wakefit",
                            "reason_code": "CUSTOMER_NOT_REACHABLE",
                            "payment_mode": "COD",
                            "cod_amount": 499,
                            "customer": {
                                "name": "Priya Verma",
                                "phone": "9876543210",
                                "preferred_language": "hinglish",
                            },
                            "address": {"line1": "12 Park St", "city": "Delhi", "pincode": "110001"},
                        }
                    ],
                    "next_page": None,
                },
            ),
            httpx.Response(
                200,
                json={
                    "items": [
                        {
                            "awb": "AWB-OPS-1",
                            "ndr_id": "NDR-OPS-1",
                            "brand": "Wakefit",
                            "reason_code": "CUSTOMER_NOT_REACHABLE",
                            "payment_mode": "COD",
                            "cod_amount": 499,
                            "customer": {
                                "name": "Priya Verma",
                                "phone": "9876543210",
                                "preferred_language": "hinglish",
                            },
                            "address": {"line1": "12 Park St", "city": "Delhi", "pincode": "110001"},
                        }
                    ],
                    "next_page": None,
                },
            ),
        ]
    )
    reattempt_route = respx.post(f"{base_url}/v1/shipments/AWB-OPS-1/reattempt").mock(
        return_value=httpx.Response(200, json={"status": "REATTEMPT_SCHEDULED"})
    )
    tms_ship_route = respx.get(f"{base_url}/v1/shipments/AWB-OPS-1").mock(
        return_value=httpx.Response(
            200,
            json={
                "awb": "AWB-OPS-1",
                "status": "REATTEMPT_SCHEDULED",
                "timeline": [{"event": "REATTEMPT_SCHEDULED"}],
            },
        )
    )

    app = create_app(settings.model_copy(update={"enable_eval_hooks": False}))
    with TestClient(app) as client:
        client.app.state.agent_orchestrator._llm_client = StubLLM(
            [
                AgentTurnDecision(
                    detected_language="hinglish",
                    intent="reattempt",
                    reply_text="Confirm?",
                    reattempt_date=target_date,
                    reattempt_slot="afternoon",
                ),
                AgentTurnDecision(
                    detected_language="hinglish",
                    intent="confirm_pending",
                    reply_text="Done",
                ),
            ]
        )

        sync = client.post("/api/ops/sync", json={"limit": 10}, headers=headers)
        assert sync.status_code == 200 and sync.json() == {"synced": 1}

        webhook = client.post(
            "/api/webhooks/tms",
            json={
                "awb": "AWB-OPS-2",
                "ndr_id": "NDR-OPS-2",
                "brand": "boAt",
                "reason_code": "ADDRESS_ISSUE",
                "customer": {"name": "Raj", "phone": "9123456780", "preferred_language": "en"},
                "address": {"line1": "9 Hill Rd", "city": "Mumbai", "pincode": "400050"},
            },
            headers=headers,
        )
        assert webhook.status_code == 200 and webhook.json()["awb"] == "AWB-OPS-2"

        listing = client.get("/api/ops/shipments?brand=Wakefit&search=Priya", headers=headers)
        assert listing.status_code == 200
        list_body = listing.json()
        assert list_body["total"] == 1
        assert "9876543210" not in (list_body["items"][0]["customer_phone_masked"] or "")

        start = client.post("/api/ops/shipments/AWB-OPS-1/start-conversation", headers=headers)
        assert start.status_code == 200

        m1 = client.post(
            "/api/ops/shipments/AWB-OPS-1/messages",
            json={"text": "Kal dopahar bhej do", "sender": "customer"},
            headers=headers,
        )
        assert m1.status_code == 200 and target_date in m1.json()["replies"][0]

        m2 = client.post(
            "/api/ops/shipments/AWB-OPS-1/messages",
            json={"text": "Haan sahi hai", "sender": "customer"},
            headers=headers,
        )
        assert m2.status_code == 200 and len(reattempt_route.calls) == 1

        human = client.post(
            "/api/ops/shipments/AWB-OPS-1/messages",
            json={"text": "Ops agent calling you shortly.", "sender": "ops_human"},
            headers=headers,
        )
        assert human.status_code == 200

        takeover_list = client.get("/api/ops/shipments?human_takeover=true", headers=headers)
        assert takeover_list.json()["total"] == 1

        override = client.post(
            "/api/ops/shipments/AWB-OPS-1/actions",
            json={
                "action": "reattempt",
                "date": target_date,
                "slot": "evening",
                "override_reason": "customer requested evening slot",
            },
            headers=headers,
        )
        assert override.status_code == 200 and override.json()["ok"] is True

        detail_local = client.get("/api/ops/shipments/AWB-OPS-1", headers=headers)
        assert detail_local.status_code == 200
        assert detail_local.json()["tms_timeline"] is None
        assert not tms_ship_route.called

        detail_tms = client.get("/api/ops/shipments/AWB-OPS-1?include_tms=true", headers=headers)
        assert detail_tms.status_code == 200
        assert len(detail_tms.json()["tms_timeline"]) == 1
        assert tms_ship_route.called

        metrics = client.get("/api/ops/metrics", headers=headers)
        assert metrics.status_code == 200
        m_body = metrics.json()
        assert m_body["total_shipments"] == 2
        assert m_body["contacted"] == 1
        assert m_body["rescued"] == 1
        assert m_body["rescued_pct"] == 100.0
        assert m_body["needs_human"] == 1
        assert m_body["median_time_to_resolve_minutes"] is not None
        assert m_body["cost_per_rescued_inr"] > 0

        release = client.post(
            "/api/ops/shipments/AWB-OPS-1/takeover",
            json={"active": False},
            headers=headers,
        )
        assert release.status_code == 200 and release.json()["human_takeover"] is False


def test_resolved_tickets_and_cross_tenant_scope(tenant_key: str) -> None:
    ticket_a = f"ZZZ-TEST-A-{uuid.uuid4().hex[:6]}"
    ticket_b = f"ZZZ-TEST-B-{uuid.uuid4().hex[:6]}"
    awb_a = f"EVAL-{ticket_a}"
    awb_scope = f"AWB-SCOPE-{uuid.uuid4().hex[:6]}"
    tenant_hash = hash_tenant_key(tenant_key)

    with SessionLocal() as db:
        db.add_all(
            [
                EvalResolvedTicket(
                    conversation_id=ticket_a,
                    awb=awb_a,
                    action="address_update",
                    language="hinglish",
                    brand="Bewakoof",
                    reason_code="ADDRESS_ISSUE",
                    passed=True,
                    latency_sec=2.1,
                    input_tokens=400,
                    output_tokens=80,
                    cost_inr=0.05,
                    opening_message="Hi! Please share your address.",
                    customer_turns=["Flat 9, near Park, 560038", "Haan"],
                    agent_replies=[["Confirm address?"], ["Done!"]],
                    writes=[{"action": "address_update", "landmark": "Park", "pincode": "560038"}],
                    conv_status="resolved",
                    shipment_status="address_updated",
                    gold={"action": "address_update"},
                ),
                EvalResolvedTicket(
                    conversation_id=ticket_b,
                    awb=f"EVAL-{ticket_b}",
                    action="reattempt",
                    language="en",
                    brand="boAt",
                    reason_code="CUSTOMER_NOT_REACHABLE",
                    passed=True,
                    latency_sec=1.9,
                    input_tokens=300,
                    output_tokens=60,
                    cost_inr=0.04,
                    opening_message="Hi! Couldn't reach you.",
                    customer_turns=["Tomorrow evening", "Yes"],
                    agent_replies=[["Confirm?"], ["Booked!"]],
                    writes=[{"action": "reattempt", "date": "2026-12-28", "slot": "evening"}],
                    conv_status="resolved",
                    shipment_status="reattempt_scheduled",
                    gold={"action": "reattempt"},
                ),
                Shipment(
                    tenant_hash=tenant_hash,
                    awb=awb_scope,
                    brand="Wakefit",
                    reason_code="CUSTOMER_NOT_REACHABLE",
                    status="open",
                    customer_name="Scope User",
                    customer_phone="9876543210",
                ),
            ]
        )
        db.commit()

    try:
        app = create_app()
        with TestClient(app) as client:
            listed = client.get("/api/ops/resolved-tickets", params={"search": awb_a})
            assert listed.status_code == 200
            body = listed.json()
            assert body["total"] == 1
            assert body["items"][0]["conversation_id"] == ticket_a
            assert "560038" in body["items"][0]["summary_line"]
            assert body["summary"]["total"] >= 2

            detail = client.get(f"/api/ops/resolved-tickets/{ticket_a}")
            assert detail.status_code == 200
            d = detail.json()
            assert d["customer_turns"] == ["Flat 9, near Park, 560038", "Haan"]
            assert d["next_id"] == ticket_b

            by_awb = client.get(f"/api/ops/resolved-tickets/{awb_a}")
            assert by_awb.status_code == 200
            assert by_awb.json()["conversation_id"] == ticket_a

            all_scope = client.get("/api/ops/shipments", params={"scope": "all", "search": awb_scope})
            assert all_scope.status_code == 200
            assert any(i["awb"] == awb_scope for i in all_scope.json()["items"])

            detail_scope = client.get(f"/api/ops/shipments/{awb_scope}", params={"scope": "all"})
            assert detail_scope.status_code == 200
            assert detail_scope.json()["customer_phone_masked"] == "******3210"
    finally:
        with SessionLocal() as db:
            db.execute(
                delete(EvalResolvedTicket).where(
                    EvalResolvedTicket.conversation_id.in_([ticket_a, ticket_b])
                )
            )
            db.commit()
