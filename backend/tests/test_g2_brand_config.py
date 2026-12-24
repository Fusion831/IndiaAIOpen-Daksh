import uuid

import httpx
import pytest
import respx
from fastapi.testclient import TestClient
from sqlalchemy import delete, select

from app.agent.orchestrator import AgentOrchestrator
from app.agent.prompts import build_system_prompt
from app.agent.schemas import AgentTurnDecision, LLMResult
from app.config import settings
from app.db.models import (
    BrandConfig,
    Conversation,
    ConversationMessage,
    Shipment,
    ShipmentEvent,
    TMSWriteOperation,
)
from app.db.session import SessionLocal
from app.main import create_app
from app.services.brand_config import get_brand_policy, upsert_brand_config
from app.services.timeline import hash_tenant_key, list_shipment_events
from app.services.writeback import WriteBackService
from app.tms.client import TMSClient
from app.tms.models import NDREvent


class StubLLM:
    def __init__(self, decisions: list[AgentTurnDecision]) -> None:
        self._decisions = list(decisions)
        self.prompts: list[str] = []

    async def decide_turn(
        self,
        system_prompt: str,
        history: list[dict[str, str]],
    ) -> LLMResult:
        _ = history
        self.prompts.append(system_prompt)
        return LLMResult(decision=self._decisions.pop(0), input_tokens=100, output_tokens=20)


async def _noop_sleep(_: float) -> None:
    return None


@pytest.fixture
def g2_brand_and_tenant() -> tuple[str, str]:
    brand = f"TestBrand-{uuid.uuid4().hex[:6]}"
    key = f"g2-test-{uuid.uuid4().hex}"
    tenant_hash = hash_tenant_key(key)
    yield brand, key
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
        db.execute(delete(BrandConfig).where(BrandConfig.brand == brand))
        db.commit()


def test_brand_config_api_and_opt_out_always_enabled(
    g2_brand_and_tenant: tuple[str, str],
) -> None:
    brand, _ = g2_brand_and_tenant
    app = create_app(settings.model_copy(update={"enable_eval_hooks": False}))
    with TestClient(app) as client:
        defaults = client.get("/api/ops/brands")
        assert defaults.status_code == 200
        assert any(item["brand"] == "Bewakoof" for item in defaults.json())

        updated = client.put(
            f"/api/ops/brands/{brand}",
            json={
                "tone": "formal",
                "allowed_actions": ["reattempt"],
                "languages": ["en", "hi"],
            },
        )
        assert updated.status_code == 200
        body = updated.json()
        assert body["tone"] == "formal"
        assert body["allowed_actions"] == ["reattempt", "opt_out"]
        assert body["languages"] == ["en", "hi"]
        assert body["is_custom"] is True

        invalid = client.put(
            f"/api/ops/brands/{brand}",
            json={"tone": "formal", "allowed_actions": ["reattempt"], "languages": []},
        )
        assert invalid.status_code == 422


@respx.mock
async def test_brand_policy_enforced_in_m4_and_m3(
    g2_brand_and_tenant: tuple[str, str],
) -> None:
    brand, tenant_key = g2_brand_and_tenant
    base_url = settings.tms_base_url.rstrip("/")
    tenant_hash = hash_tenant_key(tenant_key)

    with SessionLocal() as db:
        policy = upsert_brand_config(
            db,
            brand=brand,
            tone="formal",
            allowed_actions=["reattempt", "address"],
            languages=["en"],
        )

    respx.get(f"{base_url}/v1/ndr").mock(
        return_value=httpx.Response(
            200,
            json={
                "items": [
                    {
                        "awb": "AWB-G2-1",
                        "ndr_id": "NDR-G2-1",
                        "brand": brand,
                        "reason_code": "COD_NOT_READY",
                        "customer": {"name": "Sam", "preferred_language": "ta"},
                        "address": {"line1": "10 Main", "city": "Chennai", "pincode": "600001"},
                    }
                ],
                "next_page": None,
            },
        )
    )
    pay_route = respx.post(f"{base_url}/v1/shipments/AWB-G2-1/payment-mode").mock(
        return_value=httpx.Response(200, json={"status": "PAYMENT_UPDATED"})
    )
    opt_out_route = respx.post(f"{base_url}/v1/shipments/AWB-G2-1/opt-out").mock(
        return_value=httpx.Response(200, json={"status": "OPTED_OUT"})
    )

    llm = StubLLM(
        [
            AgentTurnDecision(
                detected_language="ta",
                intent="prepaid",
                reply_text="Confirm prepaid",
            )
        ]
    )
    async with TMSClient(
        base_url=settings.tms_base_url,
        default_api_key="unused",
        sleeper=_noop_sleep,
        jitter_fn=None,
    ) as tms_client:
        wb = WriteBackService(tms_client, SessionLocal)
        orch = AgentOrchestrator(tms_client, wb, llm, SessionLocal)

        wb.upsert_shipment_from_ndr(
            NDREvent(awb="AWB-G2-1", brand=brand, reason_code="COD_NOT_READY"),
            api_key=tenant_key,
        )
        blocked_m4 = await wb.execute_payment_mode(
            "AWB-G2-1",
            "prepaid",
            api_key=tenant_key,
            actor="agent",
        )
        assert not blocked_m4.ok and blocked_m4.recoverable and not pay_route.called

        conv_id, opening = await orch.start_conversation("AWB-G2-1", api_key=tenant_key)
        assert "Hi!" in opening[0]
        reply = await orch.handle_customer_message(conv_id, "Can I pay online?")
        assert "not enabled" in reply[0].lower()
        assert "formal" in llm.prompts[0].lower()
        assert not pay_route.called

        human_override = await wb.execute_payment_mode(
            "AWB-G2-1",
            "prepaid",
            api_key=tenant_key,
            actor="ops_human",
        )
        assert human_override.ok and len(pay_route.calls) == 1

        stop_res = await wb.execute_opt_out("AWB-G2-1", api_key=tenant_key)
        assert stop_res.ok and len(opt_out_route.calls) == 1

    with SessionLocal() as db:
        loaded = get_brand_policy(db, brand)
        prompt = build_system_prompt(
            shipment=Shipment(tenant_hash=tenant_hash, awb="AWB-G2-1", brand=brand),
            pending_action=None,
            today_ist=__import__("datetime").date(2026, 12, 25),
            brand_policy=policy,
        )
        events = list_shipment_events(db, awb="AWB-G2-1", tenant_hash=tenant_hash)
    assert loaded.tone == "formal"
    assert "reattempt, address, opt_out" in prompt
    assert any(e.event_type == "validation_failed" for e in events)
