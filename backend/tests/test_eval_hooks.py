import uuid
from datetime import date, timedelta

import httpx
import respx
from fastapi.testclient import TestClient
from sqlalchemy import delete, select

from app.agent.llm import LLMResult
from app.agent.schemas import AgentTurnDecision
from app.config import settings
from app.db.models import (
    Conversation,
    ConversationMessage,
    Shipment,
    ShipmentEvent,
    TMSWriteOperation,
)
from app.db.session import SessionLocal
from app.main import create_app
from app.services.timeline import hash_tenant_key
from app.tms.models import IST


class StubLLMClient:
    def __init__(self, decisions: list[AgentTurnDecision]) -> None:
        self._decisions = list(decisions)

    async def decide_turn(
        self,
        system_prompt: str,
        history: list[dict[str, str]],
    ) -> LLMResult:
        _ = (system_prompt, history)
        return LLMResult(decision=self._decisions.pop(0), input_tokens=100, output_tokens=30)


def _valid_date() -> str:
    candidate = date.today() + timedelta(days=1)
    if candidate.weekday() == 6:
        candidate += timedelta(days=1)
    return candidate.isoformat()


def _cleanup(api_key: str) -> None:
    tenant_hash = hash_tenant_key(api_key)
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


def test_eval_hooks_disabled_by_default() -> None:
    disabled_settings = settings.model_copy(update={"enable_eval_hooks": False})
    with TestClient(create_app(disabled_settings)) as client:
        assert (
            client.post(
                "/api/eval/conversations",
                json={"awb": "AWB1", "tms_api_key": "k"},
            ).status_code
            == 404
        )
        assert (
            client.post(
                "/api/eval/conversations/abc/messages",
                json={"text": "hello"},
            ).status_code
            == 404
        )


@respx.mock
def test_eval_hooks_end_to_end_sync_writeback() -> None:
    _ = IST
    base_url = settings.tms_base_url.rstrip("/")
    tenant_key = f"eval-tenant-{uuid.uuid4().hex}"
    target_date = _valid_date()
    ndr_route = respx.get(f"{base_url}/v1/ndr").mock(
        side_effect=[
            httpx.Response(
                200,
                json={
                    "items": [
                        {
                            "awb": "AWB-EVAL-1",
                            "ndr_id": "NDR-EVAL-1",
                            "brand": "boAt",
                            "reason_code": "CUSTOMER_NOT_REACHABLE",
                            "customer": {"name": "Riya", "preferred_language": "hinglish"},
                            "address": {"line1": "10 Main St", "city": "Mumbai", "pincode": "400001"},
                        }
                    ],
                    "next_page": None,
                },
            ),
            httpx.Response(200, json={"items": [], "next_page": None}),
            httpx.Response(401, json={"detail": "unauthorized"}),
        ]
    )
    reattempt_route = respx.post(f"{base_url}/v1/shipments/AWB-EVAL-1/reattempt").mock(
        return_value=httpx.Response(200, json={"status": "REATTEMPT_SCHEDULED"})
    )

    enabled_settings = settings.model_copy(update={"enable_eval_hooks": True})
    try:
        with TestClient(create_app(enabled_settings)) as client:
            client.app.state.agent_orchestrator._llm_client = StubLLMClient(
                [
                    AgentTurnDecision(
                        detected_language="hinglish",
                        intent="reattempt",
                        reply_text="Confirm slot?",
                        reattempt_date=target_date,
                        reattempt_slot="morning",
                    ),
                    AgentTurnDecision(
                        detected_language="hinglish",
                        intent="confirm_pending",
                        reply_text="Done",
                    ),
                ]
            )
            start = client.post(
                "/api/eval/conversations",
                json={"awb": "AWB-EVAL-1", "tms_api_key": tenant_key},
            )
            assert start.status_code == 200
            start_body = start.json()
            conv_id = start_body["conversation_id"]
            assert len(start_body["messages"]) == 1
            assert ndr_route.calls[0].request.headers["Authorization"] == f"Bearer {tenant_key}"

            turn1 = client.post(
                f"/api/eval/conversations/{conv_id}/messages",
                json={"text": "Kal subah bhej do"},
            )
            assert turn1.status_code == 200
            assert target_date in turn1.json()["messages"][0]["text"]
            assert not reattempt_route.called

            turn2 = client.post(
                f"/api/eval/conversations/{conv_id}/messages",
                json={"text": "Haan sahi hai"},
            )
            assert turn2.status_code == 200
            assert len(reattempt_route.calls) == 1
            assert (
                reattempt_route.calls[0].request.headers["Authorization"]
                == f"Bearer {tenant_key}"
            )

            assert (
                client.post(
                    "/api/eval/conversations",
                    json={"awb": "AWB-MISSING", "tms_api_key": tenant_key},
                ).status_code
                == 404
            )
            assert (
                client.post(
                    "/api/eval/conversations",
                    json={"awb": "AWB-EVAL-1", "tms_api_key": "bad-key"},
                ).status_code
                == 401
            )
            assert (
                client.post(
                    "/api/eval/conversations/not-a-uuid/messages",
                    json={"text": "hi"},
                ).status_code
                == 404
            )
    finally:
        _cleanup(tenant_key)
