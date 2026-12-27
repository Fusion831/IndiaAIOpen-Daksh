import uuid
from datetime import date, timedelta

import httpx
import respx
from fastapi.testclient import TestClient
from sqlalchemy import delete, select

from app.agent.safety import detect_message_language
from app.agent.schemas import AgentTurnDecision, LLMResult
from app.config import Settings, settings
from app.db.models import (
    Conversation,
    ConversationMessage,
    CustomerProfile,
    Shipment,
    ShipmentEvent,
    TMSWriteOperation,
)
from app.db.session import SessionLocal
from app.main import create_app
from app.services.timeline import hash_tenant_key


class StubCustomerLLM:
    def __init__(self, decisions: list[AgentTurnDecision]) -> None:
        self._decisions = list(decisions)

    async def decide_turn(
        self,
        system_prompt: str,
        history: list[dict[str, str]],
    ) -> LLMResult:
        _ = (system_prompt, history)
        return LLMResult(decision=self._decisions.pop(0), input_tokens=120, output_tokens=30)


def _valid_reattempt_date() -> str:
    candidate = date.today() + timedelta(days=1)
    if candidate.weekday() == 6:
        candidate += timedelta(days=1)
    return candidate.isoformat()


def test_detect_message_language() -> None:
    assert detect_message_language("हाँ कर दो", "en") == "hi"
    assert detect_message_language("சரி அனுப்புங்க", "en") == "ta"
    assert detect_message_language("Haan bhej do", "en") == "hinglish"
    assert detect_message_language("Yes confirm", "hi") == "en"
    assert detect_message_language("STOP", "ta") == "en"


def test_database_url_normalization() -> None:
    s1 = Settings(
        _env_file=None,
        tms_base_url="https://example.test",
        gemini_model="test-model",
        database_url="postgres://u:p@ep-pooler.neon.tech/db?sslmode=require",
        database_url_unpooled="postgresql://u:p@ep.neon.tech/db?sslmode=require",
    )
    assert s1.sqlalchemy_database_url == "postgresql+psycopg://u:p@ep-pooler.neon.tech/db?sslmode=require"
    assert s1.alembic_database_url == "postgresql+psycopg://u:p@ep.neon.tech/db?sslmode=require"

    s2 = Settings(
        _env_file=None,
        tms_base_url="https://example.test",
        gemini_model="test-model",
        database_url="postgresql://u:p@localhost:5432/db?sslmode=prefer&channel_binding=require",
    )
    assert (
        s2.sqlalchemy_database_url
        == "postgresql+psycopg://u:p@localhost:5432/db?sslmode=prefer&channel_binding=require"
    )
    assert s2.alembic_database_url == s2.sqlalchemy_database_url

    s3 = Settings(
        _env_file=None,
        tms_base_url="https://example.test",
        gemini_model="test-model",
        database_url="postgresql+psycopg://u:p@localhost:5432/db",
    )
    assert s3.sqlalchemy_database_url == "postgresql+psycopg://u:p@localhost:5432/db"
    assert s3.cors_origin_list == []


@respx.mock
def test_customer_profiles_pincodes_and_cross_language_chat() -> None:
    base_url = settings.tms_base_url.rstrip("/")
    unique_awb = f"DLVTEST{uuid.uuid4().hex[:6].upper()}"
    target_date = _valid_reattempt_date()
    tenant_hash = hash_tenant_key()
    created_profile_id: str | None = None

    respx.get(f"{base_url}/v1/pincodes/560038").mock(
        return_value=httpx.Response(200, json={"pincode": "560038", "serviceable": True})
    )
    respx.get(f"{base_url}/v1/pincodes/400001").mock(
        return_value=httpx.Response(200, json={"pincode": "400001", "serviceable": False})
    )
    respx.post(f"{base_url}/v1/sandbox/ndr").mock(
        return_value=httpx.Response(
            201,
            json={
                "ndr_id": f"NDR-{unique_awb}",
                "awb": unique_awb,
                "brand": "Wakefit",
                "reason_code": "CUSTOMER_NOT_REACHABLE",
                "attempt_no": 1,
                "payment_mode": "COD",
                "cod_amount": 699,
            },
        )
    )
    ndr_get_route = respx.get(f"{base_url}/v1/ndr").mock(
        return_value=httpx.Response(
            200,
            json={
                "items": [
                    {
                        "awb": unique_awb,
                        "ndr_id": f"NDR-{unique_awb}",
                        "brand": "Wakefit",
                        "reason_code": "CUSTOMER_NOT_REACHABLE",
                        "payment_mode": "COD",
                        "cod_amount": 399,
                        "customer": {
                            "name": "Wrong TMS Default",
                            "phone": "9999999999",
                            "preferred_language": "en",
                        },
                        "address": {"line1": "Default Rd", "city": "Mumbai", "pincode": "400013"},
                    }
                ],
                "next_page": None,
            },
        )
    )
    respx.post(f"{base_url}/v1/shipments/{unique_awb}/reattempt").mock(
        return_value=httpx.Response(
            200,
            json={"status": "REATTEMPT_SCHEDULED", "next_attempt": {"date": target_date, "slot": "evening"}},
        )
    )

    try:
        app = create_app()
        with TestClient(app) as client:
            app.state.agent_orchestrator._llm_client = StubCustomerLLM(
                [
                    AgentTurnDecision(
                        detected_language="hinglish",
                        intent="reattempt",
                        reply_text=f"Confirm karein {target_date} evening?",
                        reattempt_date=target_date,
                        reattempt_slot="evening",
                    )
                ]
            )

            catalog = client.get("/api/customer/pincodes")
            assert catalog.status_code == 200
            assert len(catalog.json()["serviceable"]) == 9

            bad_fmt = client.get("/api/customer/pincodes/56003")
            assert bad_fmt.status_code == 200
            assert bad_fmt.json()["valid"] is False

            ok_pin = client.get("/api/customer/pincodes/560038")
            assert ok_pin.status_code == 200 and ok_pin.json()["serviceable"] is True

            no_pin = client.get("/api/customer/pincodes/400001")
            assert no_pin.status_code == 200 and no_pin.json()["serviceable"] is False

            profiles = client.get("/api/customer/profiles")
            assert profiles.status_code == 200
            presets = [p for p in profiles.json() if p["is_preset"]]
            assert len(presets) >= 5

            del_preset = client.delete(f"/api/customer/profiles/{presets[0]['id']}")
            assert del_preset.status_code == 400

            created = client.post(
                "/api/customer/profiles",
                json={
                    "title": "Pytest Custom Tester",
                    "purpose": "Temporary test profile",
                    "customer_name": "Portal Tester",
                    "preferred_language": "en",
                    "default_reason_code": "CUSTOMER_NOT_REACHABLE",
                    "brand": "Bewakoof",
                    "item_name": "Oversized Tee",
                    "cod_amount": 649,
                    "address": {
                        "line1": "10 Main Rd",
                        "landmark": "Park",
                        "city": "Bengaluru",
                        "pincode": "560038",
                    },
                },
            )
            assert created.status_code == 200
            created_profile_id = created.json()["id"]

            updated = client.put(
                f"/api/customer/profiles/{created_profile_id}",
                json={
                    "title": "Pytest Custom Updated",
                    "purpose": "Updated",
                    "customer_name": "Portal Tester",
                    "preferred_language": "en",
                    "default_reason_code": "CUSTOMER_NOT_REACHABLE",
                    "brand": "Bewakoof",
                    "item_name": "Oversized Tee",
                    "cod_amount": 649,
                    "address": {
                        "line1": "10 Main Rd",
                        "landmark": "Park",
                        "city": "Bengaluru",
                        "pincode": "560038",
                    },
                },
            )
            assert updated.status_code == 200
            assert updated.json()["title"] == "Pytest Custom Updated"

            started = client.post(
                "/api/customer/conversations/start",
                json={
                    "profile_id": created_profile_id,
                    "language": "en",
                    "reason_code": "CUSTOMER_NOT_REACHABLE",
                },
            )
            assert started.status_code == 200
            s_body = started.json()
            assert s_body["awb"] == unique_awb
            assert s_body["resumed_existing"] is False
            assert s_body["brand"] == "Bewakoof"
            assert s_body["customer_name"] == "Portal Tester"
            assert s_body["address"]["pincode"] == "560038"
            assert "Bewakoof" in s_body["messages"][0]["content"]
            assert "Oversized Tee" in s_body["messages"][0]["content"]
            assert ndr_get_route.call_count == 0

            bad_city = client.patch(
                f"/api/customer/conversations/{unique_awb}/details",
                json={
                    "profile_id": created_profile_id,
                    "address": {
                        "line1": "99 MG Road",
                        "landmark": "Metro",
                        "city": "",
                        "pincode": "560038",
                    },
                },
            )
            assert bad_city.status_code == 400
            assert "City is required" in bad_city.json()["detail"]

            unserviceable = client.patch(
                f"/api/customer/conversations/{unique_awb}/details",
                json={
                    "profile_id": created_profile_id,
                    "address": {
                        "line1": "99 MG Road",
                        "landmark": "Metro",
                        "city": "Mumbai",
                        "pincode": "400001",
                    },
                },
            )
            assert unserviceable.status_code == 400
            assert "not serviceable" in unserviceable.json()["detail"].lower()

            bad_pin = client.patch(
                f"/api/customer/conversations/{unique_awb}/details",
                json={
                    "profile_id": created_profile_id,
                    "address": {
                        "line1": "99 MG Road",
                        "landmark": "Metro",
                        "city": "Bengaluru",
                        "pincode": "123",
                    },
                },
            )
            assert bad_pin.status_code == 400

            patched = client.patch(
                f"/api/customer/conversations/{unique_awb}/details",
                json={
                    "profile_id": created_profile_id,
                    "customer_name": "Meera Updated",
                    "phone": "+91 98765 43210",
                    "address": {
                        "line1": "12 Church Street",
                        "landmark": "Near Metro Gate 1",
                        "city": "Bengaluru",
                        "pincode": "560038",
                    },
                },
            )
            assert patched.status_code == 200
            p_body = patched.json()
            assert p_body["customer_name"] == "Meera Updated"
            assert p_body["phone"] == "+91 98765 43210"
            assert p_body["address"]["line1"] == "12 Church Street"
            assert p_body["address"]["landmark"] == "Near Metro Gate 1"
            assert p_body["address"]["pincode"] == "560038"

            refreshed_profiles = client.get("/api/customer/profiles").json()
            saved_profile = next(p for p in refreshed_profiles if p["id"] == created_profile_id)
            assert saved_profile["customer_name"] == "Meera Updated"
            assert saved_profile["address"]["line1"] == "12 Church Street"

            ops_detail = client.get(f"/api/ops/shipments/{unique_awb}")
            assert ops_detail.status_code == 200
            d_body = ops_detail.json()
            assert d_body["brand"] == "Bewakoof"
            assert d_body["cod_amount"] == 649
            assert d_body["customer_name"] == "Meera Updated"
            assert d_body["address"]["line1"] == "12 Church Street"
            assert d_body["address"]["pincode"] == "560038"
            pin_events = [e for e in d_body["local_events"] if e["event_type"] == "pincode_checked"]
            assert any(e["payload"]["pincode"] == "400001" and e["payload"]["serviceable"] is False for e in pin_events)
            assert any(e["payload"]["pincode"] == "560038" and e["payload"]["serviceable"] is True for e in pin_events)
            profile_events = [e for e in d_body["local_events"] if e["event_type"] == "profile_updated"]
            assert len(profile_events) == 1
            assert profile_events[0]["payload"]["phone"] == "********3210"
            assert profile_events[0]["payload"]["address"]["line1"] == "[ADDRESS]"
            assert "98765" not in str(profile_events[0]["payload"])

            resumed = client.post(
                "/api/customer/conversations/start",
                json={
                    "profile_id": created_profile_id,
                    "language": "en",
                    "reason_code": "CUSTOMER_NOT_REACHABLE",
                    "awb": unique_awb,
                },
            )
            assert resumed.status_code == 200
            assert resumed.json()["resumed_existing"] is True

            ops_list = client.get("/api/ops/shipments", params={"search": unique_awb})
            assert ops_list.status_code == 200
            assert any(i["awb"] == unique_awb for i in ops_list.json()["items"])

            t1 = client.post(
                f"/api/customer/conversations/{unique_awb}/messages",
                json={"text": "Kal evening bhej do"},
            )
            assert t1.status_code == 200
            assert t1.json()["language"] == "hinglish"

            t2 = client.post(
                f"/api/customer/conversations/{unique_awb}/messages",
                json={"text": "हाँ कर दो"},
            )
            assert t2.status_code == 200
            assert t2.json()["language"] == "hi"
            assert t2.json()["shipment_status"] == "reattempt_scheduled"
            assert "हो गया" in t2.json()["replies"][0]

            deleted = client.delete(f"/api/customer/profiles/{created_profile_id}")
            assert deleted.status_code == 200
            created_profile_id = None
    finally:
        with SessionLocal() as db:
            conv_ids = list(
                db.scalars(
                    select(Conversation.id).where(
                        Conversation.tenant_hash == tenant_hash,
                        Conversation.awb == unique_awb,
                    )
                ).all()
            )
            if conv_ids:
                db.execute(
                    delete(ConversationMessage).where(
                        ConversationMessage.conversation_id.in_(conv_ids)
                    )
                )
            db.execute(
                delete(Conversation).where(
                    Conversation.tenant_hash == tenant_hash,
                    Conversation.awb == unique_awb,
                )
            )
            db.execute(
                delete(ShipmentEvent).where(
                    ShipmentEvent.tenant_hash == tenant_hash,
                    ShipmentEvent.awb == unique_awb,
                )
            )
            db.execute(
                delete(TMSWriteOperation).where(
                    TMSWriteOperation.tenant_hash == tenant_hash,
                    TMSWriteOperation.awb == unique_awb,
                )
            )
            db.execute(
                delete(Shipment).where(
                    Shipment.tenant_hash == tenant_hash,
                    Shipment.awb == unique_awb,
                )
            )
            if created_profile_id is not None:
                db.execute(delete(CustomerProfile).where(CustomerProfile.id == uuid.UUID(created_profile_id)))
            db.commit()
