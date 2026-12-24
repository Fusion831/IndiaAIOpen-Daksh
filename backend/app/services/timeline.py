import hashlib
import re
import uuid
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.db.models import ShipmentEvent

SECRET_KEYS = frozenset({"tms_api_key", "api_key", "authorization", "token"})
PHONE_KEYS = frozenset({"phone", "customer_phone"})
ADDRESS_KEYS = frozenset({"line1", "address_line1", "street"})


def hash_tenant_key(api_key: str | None = None) -> str:
    value = api_key or settings.tms_api_key or "default"
    return hashlib.sha256(value.encode("utf-8")).hexdigest()[:16]


def sanitize_event_payload(payload: dict[str, Any] | None) -> dict[str, Any]:
    if not payload:
        return {}
    cleaned: dict[str, Any] = {}
    for key, value in payload.items():
        lower_key = key.lower()
        if lower_key in SECRET_KEYS:
            continue
        if lower_key in PHONE_KEYS and isinstance(value, str):
            digits = re.sub(r"\D", "", value)
            cleaned[key] = f"{'*' * max(len(digits) - 4, 0)}{digits[-4:]}" if digits else ""
        elif lower_key in ADDRESS_KEYS and isinstance(value, str):
            cleaned[key] = "[ADDRESS]" if value.strip() else ""
        elif isinstance(value, dict):
            cleaned[key] = sanitize_event_payload(value)
        else:
            cleaned[key] = value
    return cleaned


def append_event(
    db: Session,
    *,
    tenant_hash: str,
    awb: str,
    event_type: str,
    actor: str,
    payload: dict[str, Any] | None = None,
    conversation_id: uuid.UUID | None = None,
    idempotency_key: str | None = None,
) -> ShipmentEvent:
    event = ShipmentEvent(
        tenant_hash=tenant_hash,
        awb=awb,
        conversation_id=conversation_id,
        event_type=event_type,
        actor=actor,
        idempotency_key=idempotency_key,
        payload=sanitize_event_payload(payload),
    )
    db.add(event)
    db.flush()
    return event


def list_shipment_events(
    db: Session,
    *,
    awb: str,
    tenant_hash: str | None = None,
) -> list[ShipmentEvent]:
    stmt = select(ShipmentEvent).where(ShipmentEvent.awb == awb)
    if tenant_hash is not None:
        stmt = stmt.where(ShipmentEvent.tenant_hash == tenant_hash)
    stmt = stmt.order_by(ShipmentEvent.occurred_at.asc(), ShipmentEvent.id.asc())
    return list(db.scalars(stmt).all())
