import re
import uuid
from collections.abc import Awaitable, Callable
from datetime import UTC, date, datetime
from typing import Any

from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, sessionmaker

from app.db.models import Shipment, TMSWriteOperation
from app.db.session import SessionLocal
from app.services.brand_config import get_brand_policy
from app.services.timeline import append_event, hash_tenant_key
from app.tms.client import TMSClient
from app.tms.exceptions import TMSError, TMSValidationError
from app.tms.idempotency import generate_deterministic_idempotency_key
from app.tms.models import (
    NDREvent,
    PaymentMode,
    ReattemptSlot,
    TMSActionResponse,
    validate_reattempt_date,
)

PINCODE_PATTERN = re.compile(r"^\d{6}$")
VALID_SLOTS = frozenset({"morning", "afternoon", "evening"})


class WriteBackResult(BaseModel):
    ok: bool
    action: str
    awb: str
    idempotency_key: str | None = None
    replayed: bool = False
    shipment_status: str | None = None
    response: dict[str, Any] | None = None
    error: str | None = None
    recoverable: bool = False


class WriteBackService:
    def __init__(
        self,
        tms_client: TMSClient,
        session_factory: sessionmaker[Session] = SessionLocal,
    ) -> None:
        self._tms_client = tms_client
        self._session_factory = session_factory

    def _get_or_create_shipment(self, db: Session, tenant_hash: str, awb: str) -> Shipment:
        shipment = db.scalar(
            select(Shipment).where(Shipment.tenant_hash == tenant_hash, Shipment.awb == awb)
        )
        if shipment is None:
            shipment = Shipment(tenant_hash=tenant_hash, awb=awb, status="open")
            db.add(shipment)
            db.flush()
        return shipment

    def _record_validation_failure(
        self,
        *,
        tenant_hash: str,
        awb: str,
        action: str,
        actor: str,
        error: str,
        payload: dict[str, Any],
        conversation_id: uuid.UUID | None,
    ) -> WriteBackResult:
        with self._session_factory() as db:
            append_event(
                db,
                tenant_hash=tenant_hash,
                awb=awb,
                event_type="validation_failed",
                actor=actor,
                conversation_id=conversation_id,
                payload={"action": action, "error": error, **payload},
            )
            db.commit()
        return WriteBackResult(
            ok=False,
            action=action,
            awb=awb,
            error=error,
            recoverable=True,
        )

    def upsert_shipment_from_ndr(
        self,
        ndr: NDREvent,
        *,
        api_key: str | None = None,
        source: str = "poller",
        conversation_id: uuid.UUID | None = None,
    ) -> Shipment:
        tenant_hash = hash_tenant_key(api_key)
        attempted_at: datetime | None = None
        if ndr.attempted_at:
            attempted_at = datetime.fromisoformat(ndr.attempted_at)
        customer = ndr.customer or {}

        with self._session_factory() as db:
            shipment = db.scalar(
                select(Shipment).where(
                    Shipment.tenant_hash == tenant_hash,
                    Shipment.awb == ndr.awb,
                )
            )
            is_new = shipment is None
            ndr_changed = shipment is not None and ndr.ndr_id is not None and shipment.ndr_id != ndr.ndr_id

            if shipment is None:
                shipment = Shipment(
                    tenant_hash=tenant_hash,
                    awb=ndr.awb,
                    status="open",
                )
                db.add(shipment)

            if ndr.ndr_id is not None:
                shipment.ndr_id = ndr.ndr_id
            if ndr.brand is not None:
                shipment.brand = ndr.brand
            if ndr.reason_code is not None:
                shipment.reason_code = ndr.reason_code
            if ndr.payment_mode is not None:
                shipment.payment_mode = ndr.payment_mode
            if ndr.cod_amount is not None:
                shipment.cod_amount = int(ndr.cod_amount)
            if customer.get("name") is not None:
                shipment.customer_name = str(customer["name"])
            if customer.get("phone") is not None:
                shipment.customer_phone = str(customer["phone"])
            if customer.get("preferred_language") is not None:
                shipment.preferred_language = str(customer["preferred_language"])
            if isinstance(ndr.address, dict):
                shipment.address = ndr.address
            if attempted_at is not None:
                shipment.ndr_attempted_at = attempted_at

            db.flush()

            if is_new or ndr_changed:
                append_event(
                    db,
                    tenant_hash=tenant_hash,
                    awb=ndr.awb,
                    event_type="ndr_received",
                    actor="tms",
                    conversation_id=conversation_id,
                    payload={
                        "ndr_id": ndr.ndr_id,
                        "reason_code": ndr.reason_code,
                        "brand": ndr.brand,
                        "attempt_no": ndr.attempt_no,
                        "payment_mode": ndr.payment_mode,
                        "source": source,
                    },
                )

            db.commit()
            db.refresh(shipment)
            return shipment

    async def verify_pincode(
        self,
        awb: str,
        pincode: str,
        *,
        api_key: str | None = None,
        actor: str = "agent",
        conversation_id: uuid.UUID | None = None,
    ) -> tuple[bool, str | None]:
        tenant_hash = hash_tenant_key(api_key)
        cleaned = pincode.strip()

        if not PINCODE_PATTERN.fullmatch(cleaned):
            with self._session_factory() as db:
                append_event(
                    db,
                    tenant_hash=tenant_hash,
                    awb=awb,
                    event_type="pincode_checked",
                    actor=actor,
                    conversation_id=conversation_id,
                    payload={"pincode": cleaned, "valid": False, "serviceable": False},
                )
                append_event(
                    db,
                    tenant_hash=tenant_hash,
                    awb=awb,
                    event_type="validation_failed",
                    actor=actor,
                    conversation_id=conversation_id,
                    payload={
                        "action": "verify_pincode",
                        "pincode": cleaned,
                        "error": "Pincode must be a 6-digit number",
                    },
                )
                db.commit()
            return False, "Pincode must be a 6-digit number"

        result = await self._tms_client.check_pincode(cleaned, api_key=api_key)
        serviceable = result.is_serviceable

        with self._session_factory() as db:
            append_event(
                db,
                tenant_hash=tenant_hash,
                awb=awb,
                event_type="pincode_checked",
                actor=actor,
                conversation_id=conversation_id,
                payload={"pincode": cleaned, "valid": True, "serviceable": serviceable},
            )
            db.commit()

        if not serviceable:
            return False, f"Pincode {cleaned} is not serviceable"
        return True, None

    async def _execute_write(
        self,
        *,
        tenant_hash: str,
        awb: str,
        action: str,
        path: str,
        payload: dict[str, Any],
        success_status: str,
        actor: str,
        conversation_id: uuid.UUID | None,
        tms_call: Callable[[str], Awaitable[TMSActionResponse]],
        allow_when_opted_out: bool = False,
        override_reason: str | None = None,
        on_success: Callable[[Shipment], None] | None = None,
    ) -> WriteBackResult:
        idempotency_key = generate_deterministic_idempotency_key("POST", path, payload)

        with self._session_factory() as db:
            shipment = self._get_or_create_shipment(db, tenant_hash, awb)
            current_status = shipment.status

            if actor != "ops_human" and action != "opt_out":
                brand_policy = get_brand_policy(db, shipment.brand)
                if action not in brand_policy.allowed_actions:
                    error = f"Action '{action}' is disabled for brand {shipment.brand or 'default'}"
                    append_event(
                        db,
                        tenant_hash=tenant_hash,
                        awb=awb,
                        event_type="validation_failed",
                        actor=actor,
                        conversation_id=conversation_id,
                        payload={"action": action, "brand": shipment.brand, "error": error},
                    )
                    db.commit()
                    return WriteBackResult(
                        ok=False,
                        action=action,
                        awb=awb,
                        idempotency_key=idempotency_key,
                        shipment_status=shipment.status,
                        error=error,
                        recoverable=True,
                    )

            if actor != "ops_human" and not allow_when_opted_out and shipment.opted_out:
                error = "Customer has opted out of automated actions"
                append_event(
                    db,
                    tenant_hash=tenant_hash,
                    awb=awb,
                    event_type="validation_failed",
                    actor=actor,
                    conversation_id=conversation_id,
                    payload={"action": action, "error": error},
                )
                db.commit()
                return WriteBackResult(
                    ok=False,
                    action=action,
                    awb=awb,
                    idempotency_key=idempotency_key,
                    shipment_status=shipment.status,
                    error=error,
                    recoverable=True,
                )

            if actor != "ops_human" and action != "opt_out" and shipment.status == "rto_confirmed":
                error = "Shipment is already marked for RTO"
                append_event(
                    db,
                    tenant_hash=tenant_hash,
                    awb=awb,
                    event_type="validation_failed",
                    actor=actor,
                    conversation_id=conversation_id,
                    payload={"action": action, "error": error},
                )
                db.commit()
                return WriteBackResult(
                    ok=False,
                    action=action,
                    awb=awb,
                    idempotency_key=idempotency_key,
                    shipment_status=shipment.status,
                    error=error,
                    recoverable=True,
                )

            operation = db.scalar(
                select(TMSWriteOperation).where(
                    TMSWriteOperation.tenant_hash == tenant_hash,
                    TMSWriteOperation.idempotency_key == idempotency_key,
                )
            )
            if operation is not None:
                if operation.status == "succeeded":
                    return WriteBackResult(
                        ok=True,
                        action=action,
                        awb=awb,
                        idempotency_key=idempotency_key,
                        replayed=True,
                        shipment_status=shipment.status,
                        response=operation.response_payload,
                    )
                if operation.status == "in_progress":
                    return WriteBackResult(
                        ok=False,
                        action=action,
                        awb=awb,
                        idempotency_key=idempotency_key,
                        shipment_status=shipment.status,
                        error="Write already in progress",
                        recoverable=True,
                    )
                operation.status = "in_progress"
                operation.error_detail = None
            else:
                operation = TMSWriteOperation(
                    tenant_hash=tenant_hash,
                    awb=awb,
                    action=action,
                    idempotency_key=idempotency_key,
                    status="in_progress",
                    request_payload=payload,
                )
                db.add(operation)
                try:
                    db.flush()
                except IntegrityError:
                    db.rollback()
                    existing = db.scalar(
                        select(TMSWriteOperation).where(
                            TMSWriteOperation.tenant_hash == tenant_hash,
                            TMSWriteOperation.idempotency_key == idempotency_key,
                        )
                    )
                    if existing is not None and existing.status == "succeeded":
                        return WriteBackResult(
                            ok=True,
                            action=action,
                            awb=awb,
                            idempotency_key=idempotency_key,
                            replayed=True,
                            shipment_status=current_status,
                            response=existing.response_payload,
                        )
                    return WriteBackResult(
                        ok=False,
                        action=action,
                        awb=awb,
                        idempotency_key=idempotency_key,
                        error="Write already in progress",
                        recoverable=True,
                    )

            attempted_payload: dict[str, Any] = {"action": action, **payload}
            if override_reason is not None:
                attempted_payload["override_reason"] = override_reason
            append_event(
                db,
                tenant_hash=tenant_hash,
                awb=awb,
                event_type="write_attempted",
                actor=actor,
                conversation_id=conversation_id,
                idempotency_key=idempotency_key,
                payload=attempted_payload,
            )
            db.commit()

        try:
            tms_response = await tms_call(idempotency_key)
        except TMSError as exc:
            with self._session_factory() as db:
                operation = db.scalar(
                    select(TMSWriteOperation).where(
                        TMSWriteOperation.tenant_hash == tenant_hash,
                        TMSWriteOperation.idempotency_key == idempotency_key,
                    )
                )
                if operation is not None:
                    operation.status = "failed"
                    operation.error_detail = exc.message
                shipment = self._get_or_create_shipment(db, tenant_hash, awb)
                shipment.status = "needs_human"
                append_event(
                    db,
                    tenant_hash=tenant_hash,
                    awb=awb,
                    event_type="write_failed",
                    actor=actor,
                    conversation_id=conversation_id,
                    idempotency_key=idempotency_key,
                    payload={
                        "action": action,
                        "error": exc.message,
                        "tms_status_code": exc.status_code,
                    },
                )
                db.commit()
            return WriteBackResult(
                ok=False,
                action=action,
                awb=awb,
                idempotency_key=idempotency_key,
                shipment_status="needs_human",
                error=exc.message,
                recoverable=False,
            )

        response_data = tms_response.model_dump()
        with self._session_factory() as db:
            operation = db.scalar(
                select(TMSWriteOperation).where(
                    TMSWriteOperation.tenant_hash == tenant_hash,
                    TMSWriteOperation.idempotency_key == idempotency_key,
                )
            )
            if operation is not None:
                operation.status = "succeeded"
                operation.response_payload = response_data
                operation.error_detail = None

            shipment = self._get_or_create_shipment(db, tenant_hash, awb)
            shipment.status = success_status
            if shipment.resolved_at is None:
                shipment.resolved_at = datetime.now(UTC)
            if on_success is not None:
                on_success(shipment)

            append_event(
                db,
                tenant_hash=tenant_hash,
                awb=awb,
                event_type="write_succeeded",
                actor=actor,
                conversation_id=conversation_id,
                idempotency_key=idempotency_key,
                payload={
                    "action": action,
                    "tms_status": response_data.get("status"),
                    "replayed_from_cache": False,
                },
            )
            db.commit()

        return WriteBackResult(
            ok=True,
            action=action,
            awb=awb,
            idempotency_key=idempotency_key,
            replayed=False,
            shipment_status=success_status,
            response=response_data,
        )

    async def execute_reattempt(
        self,
        awb: str,
        reattempt_date: str,
        slot: ReattemptSlot,
        note: str | None = None,
        *,
        api_key: str | None = None,
        actor: str = "agent",
        conversation_id: uuid.UUID | None = None,
        today_ist: date | None = None,
        override_reason: str | None = None,
    ) -> WriteBackResult:
        tenant_hash = hash_tenant_key(api_key)
        try:
            validated_date = validate_reattempt_date(reattempt_date, today_ist=today_ist)
        except TMSValidationError as exc:
            return self._record_validation_failure(
                tenant_hash=tenant_hash,
                awb=awb,
                action="reattempt",
                actor=actor,
                error=exc.message,
                payload={"date": reattempt_date, "slot": slot},
                conversation_id=conversation_id,
            )

        if slot not in VALID_SLOTS:
            return self._record_validation_failure(
                tenant_hash=tenant_hash,
                awb=awb,
                action="reattempt",
                actor=actor,
                error=f"Invalid slot: {slot}",
                payload={"date": validated_date, "slot": slot},
                conversation_id=conversation_id,
            )

        payload: dict[str, Any] = {"date": validated_date, "slot": slot}
        if note is not None:
            payload["note"] = note

        return await self._execute_write(
            tenant_hash=tenant_hash,
            awb=awb,
            action="reattempt",
            path=f"/v1/shipments/{awb}/reattempt",
            payload=payload,
            success_status="reattempt_scheduled",
            actor=actor,
            conversation_id=conversation_id,
            override_reason=override_reason,
            tms_call=lambda key: self._tms_client.schedule_reattempt(
                awb,
                validated_date,
                slot,
                note=note,
                api_key=api_key,
                idempotency_key=key,
                today_ist=today_ist,
            ),
        )

    async def execute_address_update(
        self,
        awb: str,
        line1: str,
        landmark: str,
        pincode: str,
        city: str | None = None,
        *,
        api_key: str | None = None,
        actor: str = "agent",
        conversation_id: uuid.UUID | None = None,
        override_reason: str | None = None,
    ) -> WriteBackResult:
        tenant_hash = hash_tenant_key(api_key)
        cleaned_line1 = line1.strip()
        cleaned_landmark = landmark.strip()
        cleaned_pincode = pincode.strip()

        if not cleaned_line1 or not cleaned_landmark or not cleaned_pincode:
            return self._record_validation_failure(
                tenant_hash=tenant_hash,
                awb=awb,
                action="address",
                actor=actor,
                error="line1, landmark, and pincode are required",
                payload={"pincode": cleaned_pincode},
                conversation_id=conversation_id,
            )

        resolved_city = city.strip() if city else ""
        if not resolved_city:
            with self._session_factory() as db:
                shipment = db.scalar(
                    select(Shipment).where(Shipment.tenant_hash == tenant_hash, Shipment.awb == awb)
                )
                if shipment is not None and isinstance(shipment.address, dict):
                    resolved_city = str(shipment.address.get("city") or "").strip()

        if not resolved_city:
            return self._record_validation_failure(
                tenant_hash=tenant_hash,
                awb=awb,
                action="address",
                actor=actor,
                error="city is required",
                payload={"pincode": cleaned_pincode},
                conversation_id=conversation_id,
            )

        serviceable, pin_error = await self.verify_pincode(
            awb,
            cleaned_pincode,
            api_key=api_key,
            actor=actor,
            conversation_id=conversation_id,
        )
        if not serviceable:
            return WriteBackResult(
                ok=False,
                action="address",
                awb=awb,
                error=pin_error,
                recoverable=True,
            )

        payload = {
            "line1": cleaned_line1,
            "landmark": cleaned_landmark,
            "city": resolved_city,
            "pincode": cleaned_pincode,
        }

        def apply_address(shipment: Shipment) -> None:
            shipment.address = payload

        return await self._execute_write(
            tenant_hash=tenant_hash,
            awb=awb,
            action="address",
            path=f"/v1/shipments/{awb}/address",
            payload=payload,
            success_status="address_updated",
            actor=actor,
            conversation_id=conversation_id,
            override_reason=override_reason,
            on_success=apply_address,
            tms_call=lambda key: self._tms_client.update_address(
                awb,
                cleaned_line1,
                cleaned_landmark,
                resolved_city,
                cleaned_pincode,
                check_serviceability=False,
                api_key=api_key,
                idempotency_key=key,
            ),
        )

    async def execute_payment_mode(
        self,
        awb: str,
        mode: PaymentMode = "prepaid",
        *,
        api_key: str | None = None,
        actor: str = "agent",
        conversation_id: uuid.UUID | None = None,
    ) -> WriteBackResult:
        tenant_hash = hash_tenant_key(api_key)
        if mode != "prepaid":
            return self._record_validation_failure(
                tenant_hash=tenant_hash,
                awb=awb,
                action="payment_mode",
                actor=actor,
                error="Only prepaid mode is supported",
                payload={"mode": mode},
                conversation_id=conversation_id,
            )

        def apply_payment(shipment: Shipment) -> None:
            shipment.payment_mode = "PREPAID"

        return await self._execute_write(
            tenant_hash=tenant_hash,
            awb=awb,
            action="payment_mode",
            path=f"/v1/shipments/{awb}/payment-mode",
            payload={"mode": mode},
            success_status="prepaid_switched",
            actor=actor,
            conversation_id=conversation_id,
            on_success=apply_payment,
            tms_call=lambda key: self._tms_client.switch_payment_mode(
                awb,
                mode=mode,
                api_key=api_key,
                idempotency_key=key,
            ),
        )

    async def execute_rto(
        self,
        awb: str,
        reason: str,
        *,
        api_key: str | None = None,
        actor: str = "agent",
        conversation_id: uuid.UUID | None = None,
    ) -> WriteBackResult:
        tenant_hash = hash_tenant_key(api_key)
        cleaned_reason = reason.strip()
        if not cleaned_reason:
            return self._record_validation_failure(
                tenant_hash=tenant_hash,
                awb=awb,
                action="rto",
                actor=actor,
                error="reason is required",
                payload={},
                conversation_id=conversation_id,
            )

        return await self._execute_write(
            tenant_hash=tenant_hash,
            awb=awb,
            action="rto",
            path=f"/v1/shipments/{awb}/rto",
            payload={"reason": cleaned_reason},
            success_status="rto_confirmed",
            actor=actor,
            conversation_id=conversation_id,
            tms_call=lambda key: self._tms_client.trigger_rto(
                awb,
                cleaned_reason,
                api_key=api_key,
                idempotency_key=key,
            ),
        )

    async def execute_opt_out(
        self,
        awb: str,
        *,
        api_key: str | None = None,
        actor: str = "customer",
        conversation_id: uuid.UUID | None = None,
        trigger_text: str = "STOP",
    ) -> WriteBackResult:
        tenant_hash = hash_tenant_key(api_key)
        with self._session_factory() as db:
            append_event(
                db,
                tenant_hash=tenant_hash,
                awb=awb,
                event_type="stop_intercepted",
                actor=actor,
                conversation_id=conversation_id,
                payload={"trigger": trigger_text},
            )
            db.commit()

        def apply_opt_out(shipment: Shipment) -> None:
            shipment.opted_out = True

        return await self._execute_write(
            tenant_hash=tenant_hash,
            awb=awb,
            action="opt_out",
            path=f"/v1/shipments/{awb}/opt-out",
            payload={},
            success_status="opted_out",
            actor=actor,
            conversation_id=conversation_id,
            allow_when_opted_out=True,
            on_success=apply_opt_out,
            tms_call=lambda key: self._tms_client.opt_out(
                awb,
                api_key=api_key,
                idempotency_key=key,
            ),
        )

    def mark_needs_human(
        self,
        awb: str,
        reason: str,
        *,
        api_key: str | None = None,
        actor: str = "system",
        conversation_id: uuid.UUID | None = None,
    ) -> Shipment:
        tenant_hash = hash_tenant_key(api_key)
        with self._session_factory() as db:
            shipment = self._get_or_create_shipment(db, tenant_hash, awb)
            shipment.status = "needs_human"
            append_event(
                db,
                tenant_hash=tenant_hash,
                awb=awb,
                event_type="human_escalation",
                actor=actor,
                conversation_id=conversation_id,
                payload={"reason": reason},
            )
            db.commit()
            db.refresh(shipment)
            return shipment

    def mark_closed_politely(
        self,
        awb: str,
        reason: str,
        *,
        api_key: str | None = None,
        actor: str = "agent",
        conversation_id: uuid.UUID | None = None,
    ) -> Shipment:
        tenant_hash = hash_tenant_key(api_key)
        with self._session_factory() as db:
            shipment = self._get_or_create_shipment(db, tenant_hash, awb)
            shipment.status = "closed_politely"
            if shipment.resolved_at is None:
                shipment.resolved_at = datetime.now(UTC)
            append_event(
                db,
                tenant_hash=tenant_hash,
                awb=awb,
                event_type="conversation_closed",
                actor=actor,
                conversation_id=conversation_id,
                payload={"reason": reason},
            )
            db.commit()
            db.refresh(shipment)
            return shipment

    def set_human_takeover(
        self,
        awb: str,
        active: bool,
        *,
        api_key: str | None = None,
        actor: str = "ops_human",
        conversation_id: uuid.UUID | None = None,
    ) -> Shipment:
        tenant_hash = hash_tenant_key(api_key)
        with self._session_factory() as db:
            shipment = self._get_or_create_shipment(db, tenant_hash, awb)
            shipment.human_takeover = active
            append_event(
                db,
                tenant_hash=tenant_hash,
                awb=awb,
                event_type="human_takeover_started" if active else "human_takeover_ended",
                actor=actor,
                conversation_id=conversation_id,
                payload={"human_takeover": active},
            )
            db.commit()
            db.refresh(shipment)
            return shipment
