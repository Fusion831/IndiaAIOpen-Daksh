import uuid
from datetime import date

import httpx
import pytest
import respx
from fastapi.testclient import TestClient
from sqlalchemy import delete, select

from app.config import settings
from app.db.models import Shipment, ShipmentEvent, TMSWriteOperation
from app.db.session import SessionLocal
from app.main import create_app
from app.services.timeline import hash_tenant_key, list_shipment_events
from app.services.writeback import WriteBackService
from app.tms.client import TMSClient
from app.tms.models import NDREvent


async def _noop_sleep(_: float) -> None:
    return None


@pytest.fixture
def tenant_key() -> str:
    key = f"m4-test-{uuid.uuid4().hex}"
    tenant_hash = hash_tenant_key(key)
    yield key
    with SessionLocal() as db:
        db.execute(delete(ShipmentEvent).where(ShipmentEvent.tenant_hash == tenant_hash))
        db.execute(delete(TMSWriteOperation).where(TMSWriteOperation.tenant_hash == tenant_hash))
        db.execute(delete(Shipment).where(Shipment.tenant_hash == tenant_hash))
        db.commit()


def _make_client() -> TMSClient:
    return TMSClient(
        base_url=settings.tms_base_url,
        default_api_key="unused-default",
        max_retries=2,
        sleeper=_noop_sleep,
        jitter_fn=None,
    )


def _sample_ndr(awb: str, ndr_id: str = "NDR-1", city: str = "Pune") -> NDREvent:
    return NDREvent(
        awb=awb,
        ndr_id=ndr_id,
        brand="Bewakoof",
        reason_code="ADDRESS_ISSUE",
        attempt_no=1,
        attempted_at="2026-12-23T10:00:00Z",
        payment_mode="COD",
        cod_amount=699,
        customer={"name": "Aarav", "phone": "9876543210", "preferred_language": "hinglish"},
        address={"line1": "12 MG Road", "city": city, "pincode": "411001"},
    )


def test_upsert_shipment_from_ndr_is_idempotent(tenant_key: str) -> None:
    tenant_hash = hash_tenant_key(tenant_key)
    service = WriteBackService(_make_client(), SessionLocal)
    ndr = _sample_ndr("AWB-INGEST-1")

    first = service.upsert_shipment_from_ndr(ndr, api_key=tenant_key, source="webhook")
    second = service.upsert_shipment_from_ndr(ndr, api_key=tenant_key, source="poller")

    assert first.id == second.id
    with SessionLocal() as db:
        events = list_shipment_events(db, awb="AWB-INGEST-1", tenant_hash=tenant_hash)
    assert [e.event_type for e in events] == ["ndr_received"]


@respx.mock
async def test_reattempt_validation_and_db_idempotency_short_circuit(tenant_key: str) -> None:
    base_url = settings.tms_base_url.rstrip("/")
    route = respx.post(f"{base_url}/v1/shipments/AWB-RE-1/reattempt").mock(
        return_value=httpx.Response(200, json={"status": "REATTEMPT_SCHEDULED"})
    )
    tenant_hash = hash_tenant_key(tenant_key)
    today = date(2026, 12, 24)

    async with _make_client() as client:
        service = WriteBackService(client, SessionLocal)
        service.upsert_shipment_from_ndr(_sample_ndr("AWB-RE-1"), api_key=tenant_key)

        bad_sunday = await service.execute_reattempt(
            "AWB-RE-1",
            "2026-12-27",
            "morning",
            api_key=tenant_key,
            today_ist=today,
        )
        assert not bad_sunday.ok
        assert bad_sunday.recoverable
        assert not route.called

        bad_slot = await service.execute_reattempt(
            "AWB-RE-1",
            "2026-12-25",
            "night",  # type: ignore[arg-type]
            api_key=tenant_key,
            today_ist=today,
        )
        assert not bad_slot.ok
        assert bad_slot.recoverable
        assert not route.called

        first = await service.execute_reattempt(
            "AWB-RE-1",
            "2026-12-25",
            "afternoon",
            note="Call first",
            api_key=tenant_key,
            today_ist=today,
        )
        second = await service.execute_reattempt(
            "AWB-RE-1",
            "2026-12-25",
            "afternoon",
            note="Call first",
            api_key=tenant_key,
            today_ist=today,
        )

    assert first.ok and not first.replayed
    assert first.shipment_status == "reattempt_scheduled"
    assert second.ok and second.replayed
    assert second.idempotency_key == first.idempotency_key
    assert len(route.calls) == 1

    with SessionLocal() as db:
        shipment = db.scalar(
            select(Shipment).where(Shipment.tenant_hash == tenant_hash, Shipment.awb == "AWB-RE-1")
        )
        events = list_shipment_events(db, awb="AWB-RE-1", tenant_hash=tenant_hash)
    assert shipment is not None and shipment.status == "reattempt_scheduled"
    assert [e.event_type for e in events] == [
        "ndr_received",
        "validation_failed",
        "validation_failed",
        "write_attempted",
        "write_succeeded",
    ]


@respx.mock
async def test_address_update_validates_pincode_and_defaults_city(tenant_key: str) -> None:
    base_url = settings.tms_base_url.rstrip("/")
    bad_pin_route = respx.get(f"{base_url}/v1/pincodes/999999").mock(
        return_value=httpx.Response(200, json={"pincode": "999999", "serviceable": False})
    )
    ok_pin_route = respx.get(f"{base_url}/v1/pincodes/411021").mock(
        return_value=httpx.Response(200, json={"pincode": "411021", "serviceable": True})
    )
    addr_route = respx.post(f"{base_url}/v1/shipments/AWB-ADDR-1/address").mock(
        return_value=httpx.Response(200, json={"status": "ADDRESS_UPDATED"})
    )
    tenant_hash = hash_tenant_key(tenant_key)

    async with _make_client() as client:
        service = WriteBackService(client, SessionLocal)
        service.upsert_shipment_from_ndr(_sample_ndr("AWB-ADDR-1", city="Pune"), api_key=tenant_key)

        invalid_fmt, _ = await service.verify_pincode("AWB-ADDR-1", "41102", api_key=tenant_key)
        assert not invalid_fmt

        unserviceable = await service.execute_address_update(
            "AWB-ADDR-1",
            "Flat 302",
            "SBI ATM",
            "999999",
            api_key=tenant_key,
        )
        assert not unserviceable.ok and unserviceable.recoverable
        assert bad_pin_route.called
        assert not addr_route.called

        updated = await service.execute_address_update(
            "AWB-ADDR-1",
            "Flat 302, Shanti Apartments",
            "SBI ATM",
            "411021",
            api_key=tenant_key,
        )

    assert updated.ok and updated.shipment_status == "address_updated"
    assert len(ok_pin_route.calls) == 1
    assert len(addr_route.calls) == 1
    assert b'"city":"Pune"' in addr_route.calls[0].request.content

    with SessionLocal() as db:
        shipment = db.scalar(
            select(Shipment).where(
                Shipment.tenant_hash == tenant_hash,
                Shipment.awb == "AWB-ADDR-1",
            )
        )
    assert shipment is not None and shipment.address["pincode"] == "411021"


@respx.mock
async def test_payment_rto_opt_out_and_human_override(tenant_key: str) -> None:
    base_url = settings.tms_base_url.rstrip("/")
    respx.post(f"{base_url}/v1/shipments/AWB-PAY-1/payment-mode").mock(
        return_value=httpx.Response(200, json={"status": "PAYMENT_UPDATED"})
    )
    respx.post(f"{base_url}/v1/shipments/AWB-RTO-1/rto").mock(
        return_value=httpx.Response(200, json={"status": "RTO_INITIATED"})
    )
    respx.post(f"{base_url}/v1/shipments/AWB-STOP-1/opt-out").mock(
        return_value=httpx.Response(200, json={"status": "OPTED_OUT"})
    )
    reattempt_route = respx.post(f"{base_url}/v1/shipments/AWB-STOP-1/reattempt").mock(
        return_value=httpx.Response(200, json={"status": "REATTEMPT_SCHEDULED"})
    )
    today = date(2026, 12, 24)

    async with _make_client() as client:
        service = WriteBackService(client, SessionLocal)

        pay_res = await service.execute_payment_mode("AWB-PAY-1", "prepaid", api_key=tenant_key)
        assert pay_res.ok and pay_res.shipment_status == "prepaid_switched"

        bad_rto = await service.execute_rto("AWB-RTO-1", "   ", api_key=tenant_key)
        assert not bad_rto.ok and bad_rto.recoverable
        ok_rto = await service.execute_rto("AWB-RTO-1", "customer_refused", api_key=tenant_key)
        assert ok_rto.ok and ok_rto.shipment_status == "rto_confirmed"

        stop_res = await service.execute_opt_out("AWB-STOP-1", api_key=tenant_key)
        assert stop_res.ok and stop_res.shipment_status == "opted_out"

        blocked = await service.execute_reattempt(
            "AWB-STOP-1",
            "2026-12-25",
            "morning",
            api_key=tenant_key,
            actor="agent",
            today_ist=today,
        )
        assert not blocked.ok and blocked.recoverable
        assert not reattempt_route.called

        service.set_human_takeover("AWB-STOP-1", True, api_key=tenant_key)
        override = await service.execute_reattempt(
            "AWB-STOP-1",
            "2026-12-25",
            "morning",
            api_key=tenant_key,
            actor="ops_human",
            today_ist=today,
            override_reason="customer called support",
        )
        assert override.ok and len(reattempt_route.calls) == 1


@respx.mock
async def test_dropped_response_recovery_and_terminal_failure_retry(tenant_key: str) -> None:
    base_url = settings.tms_base_url.rstrip("/")
    route = respx.post(f"{base_url}/v1/shipments/AWB-FLAKY-1/reattempt").mock(
        side_effect=[
            httpx.Response(500),
            httpx.ReadTimeout("dropped"),
            httpx.Response(502),
            httpx.Response(200, json={"status": "REATTEMPT_SCHEDULED"}),
        ]
    )
    tenant_hash = hash_tenant_key(tenant_key)
    today = date(2026, 12, 24)

    async with _make_client() as client:
        service = WriteBackService(client, SessionLocal)

        failed = await service.execute_reattempt(
            "AWB-FLAKY-1",
            "2026-12-25",
            "evening",
            api_key=tenant_key,
            today_ist=today,
        )
        assert not failed.ok and not failed.recoverable
        assert failed.shipment_status == "needs_human"

        recovered = await service.execute_reattempt(
            "AWB-FLAKY-1",
            "2026-12-25",
            "evening",
            api_key=tenant_key,
            today_ist=today,
        )
        assert recovered.ok and recovered.shipment_status == "reattempt_scheduled"
        assert recovered.idempotency_key == failed.idempotency_key

    keys = [call.request.headers["Idempotency-Key"] for call in route.calls]
    assert len(keys) == 4
    assert len(set(keys)) == 1

    with SessionLocal() as db:
        op = db.scalar(
            select(TMSWriteOperation).where(
                TMSWriteOperation.tenant_hash == tenant_hash,
                TMSWriteOperation.idempotency_key == failed.idempotency_key,
            )
        )
    assert op is not None and op.status == "succeeded"


@respx.mock
def test_timeline_endpoint_local_default_and_include_tms(tenant_key: str) -> None:
    base_url = settings.tms_base_url.rstrip("/")
    tms_route = respx.get(f"{base_url}/v1/shipments/AWB-TL-1").mock(
        return_value=httpx.Response(
            200,
            json={
                "awb": "AWB-TL-1",
                "status": "OPEN",
                "timeline": [{"event": "DELIVERY_FAILED", "detail": "ADDRESS_ISSUE"}],
            },
        )
    )
    app = create_app(settings.model_copy(update={"enable_eval_hooks": False}))
    service = WriteBackService(_make_client(), SessionLocal)
    service.upsert_shipment_from_ndr(_sample_ndr("AWB-TL-1"), api_key=tenant_key)

    headers = {"X-TMS-API-Key": tenant_key}
    with TestClient(app) as client:
        missing = client.get("/api/shipments/AWB-UNKNOWN/timeline", headers=headers)
        assert missing.status_code == 404

        local_only = client.get("/api/shipments/AWB-TL-1/timeline", headers=headers)
        assert local_only.status_code == 200
        body = local_only.json()
        assert body["tms_timeline"] is None
        assert [e["event_type"] for e in body["local_events"]] == ["ndr_received"]
        assert not tms_route.called

        with_tms = client.get(
            "/api/shipments/AWB-TL-1/timeline?include_tms=true",
            headers=headers,
        )
        assert with_tms.status_code == 200
        body_tms = with_tms.json()
        assert len(body_tms["tms_timeline"]) == 1
        assert tms_route.called
