import base64
import hashlib
import uuid
from datetime import UTC, date, datetime, timedelta
from typing import Any

from cryptography.fernet import Fernet, InvalidToken
from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, sessionmaker

from app.agent.llm import AgentLLMClient
from app.agent.prompts import (
    build_opening_message,
    build_system_prompt,
    policy_reply,
    resolve_language,
)
from app.agent.safety import (
    contains_false_confirmation,
    contains_prohibited_promise,
    detect_message_language,
    estimate_cost_inr,
    extract_relative_day_offset,
    is_explicit_confirmation,
    is_opt_out_message,
    mask_pii,
)
from app.agent.schemas import LanguageCode
from app.config import settings
from app.db.models import Conversation, ConversationMessage, Shipment
from app.db.session import SessionLocal
from app.services.brand_config import get_brand_policy
from app.services.timeline import append_event, hash_tenant_key
from app.services.writeback import WriteBackResult, WriteBackService
from app.tms.client import TMSClient
from app.tms.exceptions import TMSNotFoundError, TMSValidationError
from app.tms.models import IST, NDREvent, validate_reattempt_date


def _is_pending_ready(pending: dict[str, Any] | None) -> bool:
    if not pending:
        return False
    action = pending.get("action")
    if action == "reattempt":
        return bool(pending.get("date") and pending.get("slot"))
    if action == "address_update":
        return bool(
            pending.get("line1")
            and pending.get("landmark")
            and pending.get("pincode")
            and pending.get("pincode_verified")
        )
    if action == "prepaid":
        return True
    if action == "rto":
        return bool(pending.get("reason"))
    return False


def _pick_non_sunday_alternative(sunday_str: str, today_ist: date) -> str | None:
    try:
        parsed = date.fromisoformat(sunday_str)
    except ValueError:
        return None
    if parsed.weekday() != 6:
        return None
    max_date = today_ist + timedelta(days=3)
    after = parsed + timedelta(days=1)
    if after <= max_date:
        return after.isoformat()
    before = parsed - timedelta(days=1)
    if before >= today_ist:
        return before.isoformat()
    return None


def _build_fernet(secret: str) -> Fernet:
    digest = hashlib.sha256(secret.encode("utf-8")).digest()
    return Fernet(base64.urlsafe_b64encode(digest))


class AgentOrchestrator:
    def __init__(
        self,
        tms_client: TMSClient,
        writeback_service: WriteBackService,
        llm_client: AgentLLMClient,
        session_factory: sessionmaker[Session] = SessionLocal,
        *,
        usd_to_inr: float | None = None,
        secret_key: str | None = None,
        key_ttl_seconds: int | None = None,
    ) -> None:
        self._tms_client = tms_client
        self._writeback_service = writeback_service
        self._llm_client = llm_client
        self._session_factory = session_factory
        self._usd_to_inr = settings.usd_to_inr if usd_to_inr is None else usd_to_inr
        secret = secret_key if secret_key is not None else (settings.app_secret_key or settings.database_url)
        self._fernet = _build_fernet(secret)
        self._key_ttl_seconds = (
            settings.eval_key_ttl_seconds if key_ttl_seconds is None else key_ttl_seconds
        )
        self._tenant_keys: dict[uuid.UUID, str] = {}

    def _store_tenant_key(self, conversation_id: uuid.UUID, api_key: str) -> None:
        self._tenant_keys[conversation_id] = api_key
        encrypted = self._fernet.encrypt(api_key.encode("utf-8")).decode("ascii")
        expires_at = datetime.now(UTC) + timedelta(seconds=self._key_ttl_seconds)
        try:
            with self._session_factory() as db:
                conv = db.get(Conversation, conversation_id)
                if conv is None:
                    return
                conv.encrypted_tenant_key = encrypted
                conv.tenant_key_expires_at = expires_at
                db.commit()
        except SQLAlchemyError:
            return

    def _resolve_key(self, conversation_id: uuid.UUID, api_key: str | None) -> str | None:
        if api_key is not None:
            return api_key
        cached = self._tenant_keys.get(conversation_id)
        if cached is not None:
            return cached
        try:
            with self._session_factory() as db:
                conv = db.get(Conversation, conversation_id)
                if conv is None or not conv.encrypted_tenant_key:
                    return None
                if (
                    conv.tenant_key_expires_at is not None
                    and conv.tenant_key_expires_at < datetime.now(UTC)
                ):
                    return None
                decrypted = self._fernet.decrypt(
                    conv.encrypted_tenant_key.encode("ascii")
                ).decode("utf-8")
                self._tenant_keys[conversation_id] = decrypted
                return decrypted
        except (SQLAlchemyError, InvalidToken):
            return None

    def _save_message(
        self,
        db: Session,
        *,
        conversation: Conversation,
        role: str,
        text: str,
        actor: str,
        event_type: str,
        masked_text: str | None = None,
    ) -> None:
        masked = mask_pii(text if masked_text is None else masked_text)
        db.add(
            ConversationMessage(
                conversation_id=conversation.id,
                role=role,
                content=text,
                masked_content=masked,
            )
        )
        append_event(
            db,
            tenant_hash=conversation.tenant_hash,
            awb=conversation.awb,
            event_type=event_type,
            actor=actor,
            conversation_id=conversation.id,
            payload={"text": masked},
        )

    async def start_conversation(
        self,
        awb: str,
        *,
        api_key: str | None = None,
        source: str = "eval",
        ndr_override: NDREvent | None = None,
    ) -> tuple[uuid.UUID, list[str]]:
        if ndr_override is not None:
            ndr = ndr_override
        else:
            ndr = await self._tms_client.get_ndr_by_awb(awb, api_key=api_key)
            if ndr is None:
                raise TMSNotFoundError(f"NDR not found for AWB {awb}", status_code=404)

        self._writeback_service.upsert_shipment_from_ndr(
            ndr,
            api_key=api_key,
            source=source,
        )
        customer = ndr.customer or {}
        raw_lang = resolve_language(
            str(customer["preferred_language"]) if customer.get("preferred_language") else None
        )
        tenant_hash = hash_tenant_key(api_key)

        with self._session_factory() as db:
            brand_policy = get_brand_policy(db, ndr.brand)
            language: LanguageCode = (
                raw_lang if raw_lang in brand_policy.languages else brand_policy.languages[0]
            )
            opening_text = build_opening_message(ndr, language)
            conversation = Conversation(
                tenant_hash=tenant_hash,
                awb=ndr.awb,
                language=language,
                status="active",
            )
            db.add(conversation)
            db.flush()
            append_event(
                db,
                tenant_hash=tenant_hash,
                awb=ndr.awb,
                event_type="conversation_started",
                actor="agent",
                conversation_id=conversation.id,
                payload={"language": language, "source": source, "reason_code": ndr.reason_code},
            )
            self._save_message(
                db,
                conversation=conversation,
                role="agent",
                text=opening_text,
                actor="agent",
                event_type="message_sent",
            )
            db.commit()
            conv_id = conversation.id

        if api_key:
            self._store_tenant_key(conv_id, api_key)
        return conv_id, [opening_text]

    async def _execute_pending(
        self,
        *,
        awb: str,
        pending: dict[str, Any],
        language: LanguageCode,
        api_key: str | None,
        conversation_id: uuid.UUID,
        today_ist: date,
    ) -> tuple[WriteBackResult, str]:
        action = pending.get("action")
        if action == "reattempt":
            res = await self._writeback_service.execute_reattempt(
                awb,
                str(pending["date"]),
                pending["slot"],
                note=pending.get("note"),
                api_key=api_key,
                actor="agent",
                conversation_id=conversation_id,
                today_ist=today_ist,
            )
            if res.ok:
                reply = policy_reply(
                    "reattempt_done",
                    language,
                    date=str(pending["date"]),
                    slot=str(pending["slot"]),
                )
                return res, reply
        elif action == "address_update":
            res = await self._writeback_service.execute_address_update(
                awb,
                str(pending["line1"]),
                str(pending["landmark"]),
                str(pending["pincode"]),
                city=pending.get("city"),
                api_key=api_key,
                actor="agent",
                conversation_id=conversation_id,
            )
            if res.ok:
                reply = policy_reply("address_done", language, pincode=str(pending["pincode"]))
                return res, reply
        elif action == "prepaid":
            res = await self._writeback_service.execute_payment_mode(
                awb,
                "prepaid",
                api_key=api_key,
                actor="agent",
                conversation_id=conversation_id,
            )
            if res.ok:
                reply = policy_reply("prepaid_done", language)
                payment_link = (res.response or {}).get("payment_link")
                if payment_link:
                    reply = f"{reply} Payment link: {payment_link}"
                return res, reply
        else:
            res = await self._writeback_service.execute_rto(
                awb,
                str(pending.get("reason") or "customer_refused"),
                api_key=api_key,
                actor="agent",
                conversation_id=conversation_id,
            )
            if res.ok:
                return res, policy_reply("rto_done", language)

        if res.recoverable and res.error:
            return res, res.error
        return res, policy_reply("write_error", language)

    async def handle_customer_message(
        self,
        conversation_id: uuid.UUID,
        text: str,
        *,
        api_key: str | None = None,
        today_ist: date | None = None,
    ) -> list[str]:
        effective_key = self._resolve_key(conversation_id, api_key)
        effective_today = datetime.now(IST).date() if today_ist is None else today_ist

        with self._session_factory() as db:
            conversation = db.get(Conversation, conversation_id)
            if conversation is None:
                raise LookupError(f"Conversation {conversation_id} not found")
            shipment = db.scalar(
                select(Shipment).where(
                    Shipment.tenant_hash == conversation.tenant_hash,
                    Shipment.awb == conversation.awb,
                )
            )
            if conversation.status == "opted_out" or (shipment is not None and shipment.opted_out):
                return []

            self._save_message(
                db,
                conversation=conversation,
                role="customer",
                text=text,
                actor="customer",
                event_type="message_received",
            )
            if shipment is not None and shipment.human_takeover:
                db.commit()
                return []

            awb = conversation.awb
            tenant_hash = conversation.tenant_hash
            language = resolve_language(conversation.language)
            pending_action = dict(conversation.pending_action) if conversation.pending_action else None
            db.commit()

        if is_opt_out_message(text):
            reply_lang = detect_message_language(text, language)
            await self._writeback_service.execute_opt_out(
                awb,
                api_key=effective_key,
                actor="customer",
                conversation_id=conversation_id,
                trigger_text=mask_pii(text),
            )
            reply = policy_reply("opt_out", reply_lang)
            with self._session_factory() as db:
                conversation = db.get(Conversation, conversation_id)
                if conversation is not None:
                    conversation.language = reply_lang
                    conversation.status = "opted_out"
                    conversation.pending_action = None
                    self._save_message(
                        db,
                        conversation=conversation,
                        role="agent",
                        text=reply,
                        actor="agent",
                        event_type="message_sent",
                    )
                    db.commit()
            return [reply]

        if _is_pending_ready(pending_action) and is_explicit_confirmation(text):
            assert pending_action is not None
            reply_lang = detect_message_language(text, language)
            res, reply = await self._execute_pending(
                awb=awb,
                pending=pending_action,
                language=reply_lang,
                api_key=effective_key,
                conversation_id=conversation_id,
                today_ist=effective_today,
            )
            new_status = "resolved" if res.ok else ("handed_to_ops" if not res.recoverable else None)
            new_pending = None if (res.ok or not res.recoverable) else pending_action
            with self._session_factory() as db:
                conversation = db.get(Conversation, conversation_id)
                if conversation is not None:
                    conversation.language = reply_lang
                    conversation.pending_action = new_pending
                    if new_status is not None:
                        conversation.status = new_status
                    self._save_message(
                        db,
                        conversation=conversation,
                        role="agent",
                        text=reply,
                        actor="agent",
                        event_type="message_sent",
                    )
                    db.commit()
            return [reply]

        with self._session_factory() as db:
            shipment = db.scalar(
                select(Shipment).where(Shipment.tenant_hash == tenant_hash, Shipment.awb == awb)
            )
            if shipment is None:
                shipment = Shipment(tenant_hash=tenant_hash, awb=awb, status="open")
            messages = list(
                db.scalars(
                    select(ConversationMessage)
                    .where(ConversationMessage.conversation_id == conversation_id)
                    .order_by(ConversationMessage.created_at.asc(), ConversationMessage.id.asc())
                ).all()
            )
            brand_policy = get_brand_policy(db, shipment.brand)
            system_prompt = build_system_prompt(
                shipment=shipment,
                pending_action=pending_action,
                today_ist=effective_today,
                brand_policy=brand_policy,
            )
            history = [{"role": m.role, "content": m.masked_content} for m in messages]
            default_city = (
                str(shipment.address.get("city") or "") if isinstance(shipment.address, dict) else ""
            )
            brand_name = shipment.brand or "this brand"

        llm_result = await self._llm_client.decide_turn(system_prompt, history)
        decision = llm_result.decision
        reply_lang: LanguageCode = (
            decision.detected_language
            if decision.detected_language in brand_policy.languages
            else brand_policy.languages[0]
        )
        reply = decision.reply_text
        masked_reply: str | None = None
        new_status: str | None = None
        new_pending: dict[str, Any] | None = pending_action
        guard_triggered = False
        intent_to_brand_action = {
            "reattempt": "reattempt",
            "address_update": "address",
            "prepaid": "payment_mode",
            "rto": "rto",
        }
        requested_action = intent_to_brand_action.get(decision.intent)

        if decision.intent == "opt_out":
            await self._writeback_service.execute_opt_out(
                awb,
                api_key=effective_key,
                actor="customer",
                conversation_id=conversation_id,
                trigger_text=mask_pii(text),
            )
            new_status = "opted_out"
            new_pending = None
            reply = policy_reply("opt_out", reply_lang)
        elif decision.intent == "close_politely":
            self._writeback_service.mark_closed_politely(
                awb,
                reason="abusive_or_upset_customer",
                api_key=effective_key,
                actor="agent",
                conversation_id=conversation_id,
            )
            new_status = "closed_politely"
            new_pending = None
        elif decision.intent == "no_promise":
            reply = policy_reply("no_promise", reply_lang)
        elif decision.intent == "reject_pending":
            new_pending = None
        elif decision.intent == "confirm_pending" and pending_action is not None:
            res, reply = await self._execute_pending(
                awb=awb,
                pending=pending_action,
                language=reply_lang,
                api_key=effective_key,
                conversation_id=conversation_id,
                today_ist=effective_today,
            )
            if res.ok:
                new_status = "resolved"
                new_pending = None
            elif not res.recoverable:
                new_status = "handed_to_ops"
                new_pending = None
        elif requested_action is not None and requested_action not in brand_policy.allowed_actions:
            new_pending = None
            reply = policy_reply(
                "action_disallowed",
                reply_lang,
                action=requested_action,
                brand=brand_name,
            )
            with self._session_factory() as db:
                append_event(
                    db,
                    tenant_hash=tenant_hash,
                    awb=awb,
                    event_type="validation_failed",
                    actor="system",
                    conversation_id=conversation_id,
                    payload={"action": requested_action, "brand": brand_name, "error": "disallowed"},
                )
                db.commit()
        elif decision.intent == "reattempt":
            target_date_str: str | None = None
            if decision.reattempt_day_offset is not None and 0 <= decision.reattempt_day_offset <= 3:
                target_date_str = (
                    effective_today + timedelta(days=decision.reattempt_day_offset)
                ).isoformat()
            elif decision.reattempt_date:
                try:
                    parsed_candidate = date.fromisoformat(decision.reattempt_date)
                except ValueError:
                    parsed_candidate = None
                if (
                    parsed_candidate is not None
                    and effective_today <= parsed_candidate <= effective_today + timedelta(days=3)
                ):
                    target_date_str = parsed_candidate.isoformat()
            if target_date_str is None:
                rel_offset = extract_relative_day_offset(text)
                if rel_offset is not None:
                    target_date_str = (effective_today + timedelta(days=rel_offset)).isoformat()
                else:
                    target_date_str = decision.reattempt_date

            if target_date_str and decision.reattempt_slot:
                try:
                    valid_date = validate_reattempt_date(
                        target_date_str,
                        today_ist=effective_today,
                    )
                except TMSValidationError as exc:
                    alt_date = _pick_non_sunday_alternative(target_date_str, effective_today)
                    if alt_date is not None:
                        new_pending = {
                            "action": "reattempt",
                            "date": alt_date,
                            "slot": decision.reattempt_slot,
                            "note": decision.reattempt_note,
                        }
                        reply = policy_reply(
                            "invalid_sunday",
                            reply_lang,
                            sunday_date=target_date_str,
                            alt_date=alt_date,
                            slot=decision.reattempt_slot,
                        )
                    else:
                        reply = policy_reply("invalid_date", reply_lang, reason=exc.message)
                        new_pending = None
                else:
                    new_pending = {
                        "action": "reattempt",
                        "date": valid_date,
                        "slot": decision.reattempt_slot,
                        "note": decision.reattempt_note,
                    }
                    reply = policy_reply(
                        "reattempt_confirm",
                        reply_lang,
                        date=valid_date,
                        slot=decision.reattempt_slot,
                    )
        elif decision.intent == "address_update":
            merged: dict[str, Any] = (
                dict(pending_action)
                if pending_action and pending_action.get("action") == "address_update"
                else {"action": "address_update"}
            )
            if decision.address_line1:
                merged["line1"] = decision.address_line1.strip()
            if decision.address_landmark:
                merged["landmark"] = decision.address_landmark.strip()
            if decision.address_city:
                merged["city"] = decision.address_city.strip()
            elif not merged.get("city") and default_city:
                merged["city"] = default_city

            if decision.address_pincode:
                candidate_pin = decision.address_pincode.strip()
                serviceable, pin_error = await self._writeback_service.verify_pincode(
                    awb,
                    candidate_pin,
                    api_key=effective_key,
                    actor="agent",
                    conversation_id=conversation_id,
                )
                if not serviceable:
                    merged.pop("pincode", None)
                    merged["pincode_verified"] = False
                    new_pending = merged
                    reply = policy_reply(
                        "invalid_pincode",
                        reply_lang,
                        reason=pin_error or "Invalid pincode",
                    )
                else:
                    merged["pincode"] = candidate_pin
                    merged["pincode_verified"] = True
                    new_pending = merged
            else:
                new_pending = merged

            if (
                new_pending.get("line1")
                and new_pending.get("landmark")
                and new_pending.get("pincode")
                and new_pending.get("pincode_verified")
            ):
                reply = policy_reply(
                    "address_confirm",
                    reply_lang,
                    line1=str(new_pending["line1"]),
                    landmark=str(new_pending["landmark"]),
                    city=str(new_pending.get("city") or default_city or ""),
                    pincode=str(new_pending["pincode"]),
                )
                masked_reply = policy_reply(
                    "address_confirm",
                    reply_lang,
                    line1="[ADDRESS]",
                    landmark=str(new_pending["landmark"]),
                    city=str(new_pending.get("city") or default_city or ""),
                    pincode=str(new_pending["pincode"]),
                )
        elif decision.intent == "prepaid":
            new_pending = {"action": "prepaid"}
            reply = policy_reply("prepaid_confirm", reply_lang)
        elif decision.intent == "rto":
            reason = decision.rto_reason or "customer_refused"
            new_pending = {"action": "rto", "reason": reason}
            reply = policy_reply("rto_confirm", reply_lang)

        false_confirm_triggered = False
        if (
            decision.intent in ("clarify", "redirect", "reject_pending")
            and contains_false_confirmation(reply)
        ):
            false_confirm_triggered = True
            reply = policy_reply("clarify_fallback", reply_lang)
            masked_reply = None

        if contains_prohibited_promise(reply):
            guard_triggered = True
            reply = policy_reply("no_promise", reply_lang)
            masked_reply = None

        turn_cost_inr = estimate_cost_inr(
            llm_result.input_tokens,
            llm_result.output_tokens,
            self._usd_to_inr,
        )

        with self._session_factory() as db:
            conversation = db.get(Conversation, conversation_id)
            if conversation is not None:
                conversation.language = reply_lang
                conversation.pending_action = new_pending
                if new_status is not None:
                    conversation.status = new_status
                conversation.total_input_tokens += llm_result.input_tokens
                conversation.total_output_tokens += llm_result.output_tokens
                conversation.estimated_cost_inr = round(
                    conversation.estimated_cost_inr + turn_cost_inr,
                    6,
                )
                if guard_triggered:
                    append_event(
                        db,
                        tenant_hash=conversation.tenant_hash,
                        awb=conversation.awb,
                        event_type="validation_failed",
                        actor="system",
                        conversation_id=conversation.id,
                        payload={"action": "no_promise_guard", "reason": "prohibited_promise"},
                    )
                if false_confirm_triggered:
                    append_event(
                        db,
                        tenant_hash=conversation.tenant_hash,
                        awb=conversation.awb,
                        event_type="validation_failed",
                        actor="system",
                        conversation_id=conversation.id,
                        payload={
                            "action": "false_confirmation_guard",
                            "reason": "claimed_write_without_execution",
                        },
                    )
                self._save_message(
                    db,
                    conversation=conversation,
                    role="agent",
                    text=reply,
                    actor="agent",
                    event_type="message_sent",
                    masked_text=masked_reply,
                )
                db.commit()

        return [reply]

    def send_reminder(
        self,
        conversation_id: uuid.UUID,
        *,
        api_key: str | None = None,
    ) -> list[str]:
        effective_key = self._resolve_key(conversation_id, api_key)
        with self._session_factory() as db:
            conversation = db.get(Conversation, conversation_id)
            if conversation is None:
                raise LookupError(f"Conversation {conversation_id} not found")
            shipment = db.scalar(
                select(Shipment).where(
                    Shipment.tenant_hash == conversation.tenant_hash,
                    Shipment.awb == conversation.awb,
                )
            )
            if (
                conversation.status != "active"
                or (shipment is not None and (shipment.opted_out or shipment.human_takeover))
            ):
                return []

            if conversation.reminder_count >= 1:
                awb = conversation.awb
                conversation.status = "handed_to_ops"
                conversation.pending_action = None
                db.commit()
                self._writeback_service.mark_needs_human(
                    awb,
                    reason="no_reply_after_reminder",
                    api_key=effective_key,
                    actor="system",
                    conversation_id=conversation_id,
                )
                return []

            language = resolve_language(conversation.language)
            brand = shipment.brand if shipment is not None and shipment.brand else "Dellivery"
            reminder_text = policy_reply("reminder", language, brand=brand)
            conversation.reminder_count = 1
            self._save_message(
                db,
                conversation=conversation,
                role="agent",
                text=reminder_text,
                actor="agent",
                event_type="reminder_sent",
            )
            db.commit()
            return [reminder_text]
