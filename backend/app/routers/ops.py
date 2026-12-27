import re
import statistics
from collections import defaultdict
from datetime import datetime
from typing import Annotated, Any, Literal

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request
from pydantic import BaseModel, Field
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.agent.orchestrator import AgentOrchestrator
from app.agent.quota import LLMQuotaStatus, LLMQuotaTracker
from app.agent.safety import (
    contains_prohibited_promise,
    detect_message_language,
    is_opt_out_message,
    mask_pii,
)
from app.agent.schemas import LanguageCode
from app.db.models import (
    Conversation,
    ConversationMessage,
    EvalResolvedTicket,
    Shipment,
    ShipmentEvent,
)
from app.db.session import get_db
from app.services.brand_config import (
    BrandAction,
    BrandPolicy,
    BrandTone,
    list_brand_policies,
    upsert_brand_config,
)
from app.services.timeline import append_event, hash_tenant_key, list_shipment_events
from app.services.writeback import WriteBackResult, WriteBackService
from app.tms.client import TMSClient
from app.tms.exceptions import TMSAuthError, TMSError, TMSNotFoundError
from app.tms.models import NDREvent, ReattemptSlot

ops_router = APIRouter(prefix="/api/ops", tags=["ops"])
webhook_router = APIRouter(prefix="/api/webhooks", tags=["webhooks"])

RESCUED_STATUSES = frozenset({"reattempt_scheduled", "address_updated", "prepaid_switched"})
RESOLVED_STATUSES = RESCUED_STATUSES | frozenset({"rto_confirmed", "opted_out", "closed_politely"})


def _mask_phone(phone: str | None) -> str | None:
    if not phone:
        return None
    digits = re.sub(r"\D", "", phone)
    return f"{'*' * max(len(digits) - 4, 0)}{digits[-4:]}" if digits else None


def get_tms_client(request: Request) -> TMSClient:
    return request.app.state.tms_client


def get_writeback(request: Request) -> WriteBackService:
    return request.app.state.writeback_service


def get_orchestrator(request: Request) -> AgentOrchestrator:
    return request.app.state.agent_orchestrator


def get_llm_quota_tracker(request: Request) -> LLMQuotaTracker:
    return request.app.state.llm_quota_tracker


class LLMQuotaCalibrationRequest(BaseModel):
    daily_used: int = Field(ge=0)


class OpsMetricsResponse(BaseModel):
    total_shipments: int
    contacted: int
    resolved: int
    rescued: int
    rto_confirmed: int
    opted_out: int
    needs_human: int
    rescued_pct: float
    median_time_to_resolve_minutes: float | None
    total_cost_inr: float
    cost_per_rescued_inr: float


class OpsShipmentItem(BaseModel):
    awb: str
    ndr_id: str | None = None
    brand: str | None = None
    reason_code: str | None = None
    status: str
    human_takeover: bool
    opted_out: bool
    payment_mode: str | None = None
    cod_amount: int | None = None
    customer_name: str | None = None
    customer_phone_masked: str | None = None
    city: str | None = None
    pincode: str | None = None
    conversation_id: str | None = None
    conversation_status: str | None = None
    language: str | None = None
    message_count: int = 0
    estimated_cost_inr: float = 0.0
    updated_at: datetime


class OpsFilterFacets(BaseModel):
    brands: list[str]
    reason_codes: list[str]
    statuses: list[str]


class OpsShipmentsResponse(BaseModel):
    items: list[OpsShipmentItem]
    total: int
    facets: OpsFilterFacets


class OpsMessageItem(BaseModel):
    id: str
    role: str
    content: str
    masked_content: str
    created_at: datetime


class OpsEventItem(BaseModel):
    id: str
    event_type: str
    actor: str
    idempotency_key: str | None = None
    payload: dict[str, Any]
    occurred_at: datetime


class OpsShipmentDetailResponse(BaseModel):
    awb: str
    ndr_id: str | None = None
    brand: str | None = None
    reason_code: str | None = None
    status: str
    human_takeover: bool
    opted_out: bool
    payment_mode: str | None = None
    cod_amount: int | None = None
    customer_name: str | None = None
    customer_phone_masked: str | None = None
    address: dict[str, Any]
    conversation_id: str | None = None
    conversation_status: str | None = None
    language: str | None = None
    reminder_count: int = 0
    estimated_cost_inr: float = 0.0
    messages: list[OpsMessageItem]
    local_events: list[OpsEventItem]
    tms_timeline: list[dict[str, Any]] | None = None


class OpsSyncRequest(BaseModel):
    limit: int = Field(default=25, ge=1, le=50)


class OpsTakeoverRequest(BaseModel):
    active: bool


class OpsMessageRequest(BaseModel):
    text: str = Field(min_length=1)
    sender: Literal["ops_human", "customer"] = "ops_human"


class OpsManualActionRequest(BaseModel):
    action: Literal["reattempt", "address", "prepaid", "rto", "opt_out"]
    date: str | None = None
    slot: ReattemptSlot | None = None
    note: str | None = None
    line1: str | None = None
    landmark: str | None = None
    city: str | None = None
    pincode: str | None = None
    reason: str | None = None
    override_reason: str | None = None


class BrandConfigUpdateRequest(BaseModel):
    tone: BrandTone
    allowed_actions: list[BrandAction]
    languages: list[LanguageCode] = Field(min_length=1)


class ResolvedTicketBreakdownItem(BaseModel):
    passed: int
    total: int
    pct: float
    avg_cost_inr: float


class ResolvedTicketSummary(BaseModel):
    total: int
    passed: int
    failed: int
    accuracy_pct: float
    rescued_count: int
    total_cost_inr: float
    cost_per_rescued_inr: float
    median_latency_sec: float | None = None
    by_action: dict[str, ResolvedTicketBreakdownItem]
    by_language: dict[str, ResolvedTicketBreakdownItem]
    by_brand: dict[str, ResolvedTicketBreakdownItem]


class ResolvedTicketFacets(BaseModel):
    actions: list[str]
    languages: list[str]
    brands: list[str]


class ResolvedTicketListItem(BaseModel):
    conversation_id: str
    awb: str
    brand: str
    reason_code: str
    language: str
    action: str
    passed: bool
    cost_inr: float
    latency_sec: float
    shipment_status: str | None = None
    conv_status: str | None = None
    turn_count: int
    summary_line: str


class ResolvedTicketsResponse(BaseModel):
    items: list[ResolvedTicketListItem]
    total: int
    summary: ResolvedTicketSummary
    facets: ResolvedTicketFacets


class ResolvedTicketDetail(BaseModel):
    conversation_id: str
    awb: str
    brand: str
    reason_code: str
    language: str
    action: str
    passed: bool
    failure_reason: str | None = None
    latency_sec: float
    input_tokens: int
    output_tokens: int
    cost_inr: float
    opening_message: str
    customer_turns: list[str]
    agent_replies: list[list[str]]
    writes: list[dict[str, Any]]
    conv_status: str | None = None
    shipment_status: str | None = None
    gold: dict[str, Any]
    summary_line: str
    prev_id: str | None = None
    next_id: str | None = None


def _build_ticket_summary(ticket: EvalResolvedTicket) -> str:
    writes = ticket.writes if isinstance(ticket.writes, list) else []
    first = writes[0] if writes and isinstance(writes[0], dict) else {}
    action = ticket.action
    if action == "reattempt":
        target_date = first.get("date")
        slot = first.get("slot")
        if target_date and slot:
            return f"Rescheduled delivery to {target_date} ({slot})"
        return "Rescheduled delivery for a new date and time slot"
    if action == "address_update":
        pincode = first.get("pincode")
        landmark = first.get("landmark")
        if pincode and landmark:
            return f"Updated address near {landmark} and verified pincode {pincode}"
        if pincode:
            return f"Updated delivery address and verified pincode {pincode}"
        return "Updated delivery address after pincode check"
    if action == "prepaid":
        return "Switched from cash on delivery to an online payment link"
    if action == "rto":
        if first.get("reason") == "not_ordered":
            return "Return confirmed — customer stated they never ordered"
        return "Return confirmed — customer declined the order"
    if action == "opt_out":
        return "Customer unsubscribed via STOP — further messages blocked"
    if action == "no_reply":
        return "Sent 1 gentle reminder with no reply — handed to support team"
    if action == "close_politely":
        return "Closed the conversation politely without escalation"
    if action == "no_promise":
        return "Declined discount or refund request while staying helpful"
    if action == "redirect":
        return "Guided off-topic conversation back to delivery resolution"
    return "Conversation handled and logged"


def _eval_tenant_hashes(db: Session) -> set[str]:
    rows = db.scalars(
        select(Conversation.tenant_hash)
        .where(Conversation.encrypted_tenant_key.is_not(None))
        .distinct()
    ).all()
    return set(rows)


def _latest_conversation(db: Session, tenant_hash: str, awb: str) -> Conversation | None:
    return db.scalar(
        select(Conversation)
        .where(Conversation.tenant_hash == tenant_hash, Conversation.awb == awb)
        .order_by(Conversation.created_at.desc())
        .limit(1)
    )


@ops_router.get("/metrics", response_model=OpsMetricsResponse)
def get_ops_metrics(
    db: Annotated[Session, Depends(get_db)],
    scope: Annotated[Literal["default", "all", "eval"], Query()] = "default",
    x_tms_api_key: Annotated[str | None, Header()] = None,
) -> OpsMetricsResponse:
    if x_tms_api_key is not None or scope == "default":
        tenant_hash = hash_tenant_key(x_tms_api_key)
        shipments = list(
            db.scalars(select(Shipment).where(Shipment.tenant_hash == tenant_hash)).all()
        )
        conversations = list(
            db.scalars(select(Conversation).where(Conversation.tenant_hash == tenant_hash)).all()
        )
    elif scope == "eval":
        eval_hashes = _eval_tenant_hashes(db)
        if not eval_hashes:
            shipments, conversations = [], []
        else:
            shipments = list(
                db.scalars(select(Shipment).where(Shipment.tenant_hash.in_(eval_hashes))).all()
            )
            conversations = list(
                db.scalars(
                    select(Conversation).where(Conversation.tenant_hash.in_(eval_hashes))
                ).all()
            )
    else:
        shipments = list(db.scalars(select(Shipment)).all())
        conversations = list(db.scalars(select(Conversation)).all())

    contacted_awbs = {conv.awb for conv in conversations}
    rescued = sum(1 for s in shipments if s.status in RESCUED_STATUSES)
    resolved = sum(1 for s in shipments if s.status in RESOLVED_STATUSES)
    rto_confirmed = sum(1 for s in shipments if s.status == "rto_confirmed")
    opted_out = sum(1 for s in shipments if s.opted_out or s.status == "opted_out")
    needs_human = sum(1 for s in shipments if s.status == "needs_human" or s.human_takeover)
    contacted = len(contacted_awbs)

    resolve_minutes = [
        max(0.0, (s.resolved_at - s.created_at).total_seconds() / 60.0)
        for s in shipments
        if s.resolved_at is not None
    ]
    median_minutes = round(statistics.median(resolve_minutes), 1) if resolve_minutes else None
    total_cost = round(sum(c.estimated_cost_inr for c in conversations), 4)
    rescued_pct = round(rescued / contacted * 100.0, 1) if contacted > 0 else 0.0
    cost_per_rescued = round(total_cost / rescued, 4) if rescued > 0 else 0.0

    return OpsMetricsResponse(
        total_shipments=len(shipments),
        contacted=contacted,
        resolved=resolved,
        rescued=rescued,
        rto_confirmed=rto_confirmed,
        opted_out=opted_out,
        needs_human=needs_human,
        rescued_pct=rescued_pct,
        median_time_to_resolve_minutes=median_minutes,
        total_cost_inr=total_cost,
        cost_per_rescued_inr=cost_per_rescued,
    )


@ops_router.get("/shipments", response_model=OpsShipmentsResponse)
def list_ops_shipments(
    db: Annotated[Session, Depends(get_db)],
    status: Annotated[str | None, Query()] = None,
    reason_code: Annotated[str | None, Query()] = None,
    brand: Annotated[str | None, Query()] = None,
    language: Annotated[str | None, Query()] = None,
    human_takeover: Annotated[bool | None, Query()] = None,
    search: Annotated[str | None, Query()] = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
    scope: Annotated[Literal["default", "all", "eval"], Query()] = "default",
    x_tms_api_key: Annotated[str | None, Header()] = None,
) -> OpsShipmentsResponse:
    use_tenant_filter = x_tms_api_key is not None or scope == "default"
    if use_tenant_filter:
        tenant_hash = hash_tenant_key(x_tms_api_key)
        all_ship_stmt = select(Shipment).where(Shipment.tenant_hash == tenant_hash)
        stmt = select(Shipment).where(Shipment.tenant_hash == tenant_hash)
        conv_stmt = select(Conversation).where(Conversation.tenant_hash == tenant_hash)
    elif scope == "eval":
        eval_hashes = _eval_tenant_hashes(db)
        if not eval_hashes:
            return OpsShipmentsResponse(
                items=[],
                total=0,
                facets=OpsFilterFacets(brands=[], reason_codes=[], statuses=[]),
            )
        all_ship_stmt = select(Shipment).where(Shipment.tenant_hash.in_(eval_hashes))
        stmt = select(Shipment).where(Shipment.tenant_hash.in_(eval_hashes))
        conv_stmt = select(Conversation).where(Conversation.tenant_hash.in_(eval_hashes))
    else:
        all_ship_stmt = select(Shipment)
        stmt = select(Shipment)
        conv_stmt = select(Conversation)

    all_shipments = list(
        db.scalars(all_ship_stmt.order_by(Shipment.updated_at.desc())).all()
    )
    facets = OpsFilterFacets(
        brands=sorted({s.brand for s in all_shipments if s.brand}),
        reason_codes=sorted({s.reason_code for s in all_shipments if s.reason_code}),
        statuses=sorted({s.status for s in all_shipments if s.status}),
    )

    if status:
        stmt = stmt.where(Shipment.status == status)
    if reason_code:
        stmt = stmt.where(Shipment.reason_code == reason_code)
    if brand:
        stmt = stmt.where(Shipment.brand == brand)
    if human_takeover is not None:
        stmt = stmt.where(Shipment.human_takeover == human_takeover)
    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(
                Shipment.awb.ilike(pattern),
                Shipment.brand.ilike(pattern),
                Shipment.customer_name.ilike(pattern),
            )
        )

    matched = list(db.scalars(stmt.order_by(Shipment.updated_at.desc())).all())
    conversations = list(
        db.scalars(conv_stmt.order_by(Conversation.created_at.desc())).all()
    )
    latest_conv_by_awb: dict[str, Conversation] = {}
    for conv in conversations:
        if conv.awb not in latest_conv_by_awb:
            latest_conv_by_awb[conv.awb] = conv

    msg_counts: dict[Any, int] = {}
    if latest_conv_by_awb:
        conv_ids = [c.id for c in latest_conv_by_awb.values()]
        rows = db.execute(
            select(ConversationMessage.conversation_id, func.count(ConversationMessage.id))
            .where(ConversationMessage.conversation_id.in_(conv_ids))
            .group_by(ConversationMessage.conversation_id)
        ).all()
        msg_counts = {row[0]: int(row[1]) for row in rows}

    if language:
        matched = [
            s
            for s in matched
            if (
                latest_conv_by_awb[s.awb].language
                if s.awb in latest_conv_by_awb
                else s.preferred_language
            )
            == language
        ]

    total = len(matched)
    page = matched[offset : offset + limit]
    items: list[OpsShipmentItem] = []
    for s in page:
        conv = latest_conv_by_awb.get(s.awb)
        address = s.address if isinstance(s.address, dict) else {}
        items.append(
            OpsShipmentItem(
                awb=s.awb,
                ndr_id=s.ndr_id,
                brand=s.brand,
                reason_code=s.reason_code,
                status=s.status,
                human_takeover=s.human_takeover,
                opted_out=s.opted_out,
                payment_mode=s.payment_mode,
                cod_amount=s.cod_amount,
                customer_name=s.customer_name,
                customer_phone_masked=_mask_phone(s.customer_phone),
                city=str(address["city"]) if address.get("city") else None,
                pincode=str(address["pincode"]) if address.get("pincode") else None,
                conversation_id=str(conv.id) if conv else None,
                conversation_status=conv.status if conv else None,
                language=conv.language if conv else s.preferred_language,
                message_count=msg_counts.get(conv.id, 0) if conv else 0,
                estimated_cost_inr=conv.estimated_cost_inr if conv else 0.0,
                updated_at=s.updated_at,
            )
        )

    return OpsShipmentsResponse(items=items, total=total, facets=facets)


@ops_router.get("/shipments/{awb}", response_model=OpsShipmentDetailResponse)
async def get_ops_shipment_detail(
    awb: str,
    db: Annotated[Session, Depends(get_db)],
    tms_client: Annotated[TMSClient, Depends(get_tms_client)],
    include_tms: Annotated[bool, Query()] = False,
    scope: Annotated[Literal["default", "all", "eval"], Query()] = "default",
    x_tms_api_key: Annotated[str | None, Header()] = None,
) -> OpsShipmentDetailResponse:
    if x_tms_api_key is not None or scope == "default":
        tenant_hash = hash_tenant_key(x_tms_api_key)
        shipment = db.scalar(
            select(Shipment).where(Shipment.tenant_hash == tenant_hash, Shipment.awb == awb)
        )
    elif scope == "eval":
        eval_hashes = _eval_tenant_hashes(db)
        shipment = (
            db.scalar(
                select(Shipment)
                .where(Shipment.tenant_hash.in_(eval_hashes), Shipment.awb == awb)
                .order_by(Shipment.updated_at.desc())
                .limit(1)
            )
            if eval_hashes
            else None
        )
        tenant_hash = shipment.tenant_hash if shipment is not None else ""
    else:
        shipment = db.scalar(
            select(Shipment)
            .where(Shipment.awb == awb)
            .order_by(Shipment.updated_at.desc())
            .limit(1)
        )
        tenant_hash = shipment.tenant_hash if shipment is not None else ""
    if shipment is None:
        raise HTTPException(status_code=404, detail="Shipment not found")

    conv = _latest_conversation(db, tenant_hash, awb)
    messages: list[ConversationMessage] = []
    if conv is not None:
        messages = list(
            db.scalars(
                select(ConversationMessage)
                .where(ConversationMessage.conversation_id == conv.id)
                .order_by(ConversationMessage.created_at.asc(), ConversationMessage.id.asc())
            ).all()
        )
    events = list_shipment_events(db, awb=awb, tenant_hash=tenant_hash)

    tms_timeline: list[dict[str, Any]] | None = None
    if include_tms:
        try:
            tms_shipment = await tms_client.get_shipment(awb, api_key=x_tms_api_key)
            tms_timeline = tms_shipment.timeline
        except TMSAuthError as exc:
            raise HTTPException(status_code=401, detail="Invalid TMS API key") from exc
        except TMSNotFoundError:
            tms_timeline = None
        except TMSError as exc:
            raise HTTPException(status_code=502, detail=exc.message) from exc

    return OpsShipmentDetailResponse(
        awb=shipment.awb,
        ndr_id=shipment.ndr_id,
        brand=shipment.brand,
        reason_code=shipment.reason_code,
        status=shipment.status,
        human_takeover=shipment.human_takeover,
        opted_out=shipment.opted_out,
        payment_mode=shipment.payment_mode,
        cod_amount=shipment.cod_amount,
        customer_name=shipment.customer_name,
        customer_phone_masked=_mask_phone(shipment.customer_phone),
        address=shipment.address if isinstance(shipment.address, dict) else {},
        conversation_id=str(conv.id) if conv else None,
        conversation_status=conv.status if conv else None,
        language=conv.language if conv else shipment.preferred_language,
        reminder_count=conv.reminder_count if conv else 0,
        estimated_cost_inr=conv.estimated_cost_inr if conv else 0.0,
        messages=[
            OpsMessageItem(
                id=str(m.id),
                role=m.role,
                content=m.content,
                masked_content=m.masked_content,
                created_at=m.created_at,
            )
            for m in messages
        ],
        local_events=[
            OpsEventItem(
                id=str(e.id),
                event_type=e.event_type,
                actor=e.actor,
                idempotency_key=e.idempotency_key,
                payload=e.payload,
                occurred_at=e.occurred_at,
            )
            for e in events
        ],
        tms_timeline=tms_timeline,
    )


@ops_router.post("/sync")
async def sync_open_ndrs(
    payload: OpsSyncRequest,
    tms_client: Annotated[TMSClient, Depends(get_tms_client)],
    writeback_service: Annotated[WriteBackService, Depends(get_writeback)],
    x_tms_api_key: Annotated[str | None, Header()] = None,
) -> dict[str, int]:
    try:
        page = await tms_client.list_ndrs(
            status="open",
            page=1,
            per_page=payload.limit,
            api_key=x_tms_api_key,
        )
    except TMSAuthError as exc:
        raise HTTPException(status_code=401, detail="Invalid TMS API key") from exc
    except TMSError as exc:
        raise HTTPException(status_code=502, detail=exc.message) from exc

    events = page.get_events()
    for ndr in events:
        writeback_service.upsert_shipment_from_ndr(
            ndr,
            api_key=x_tms_api_key,
            source="poller",
        )
    return {"synced": len(events)}


@ops_router.post("/shipments/{awb}/start-conversation")
async def start_ops_conversation(
    awb: str,
    orchestrator: Annotated[AgentOrchestrator, Depends(get_orchestrator)],
    x_tms_api_key: Annotated[str | None, Header()] = None,
) -> dict[str, Any]:
    try:
        conv_id, replies = await orchestrator.start_conversation(
            awb,
            api_key=x_tms_api_key,
            source="ops",
        )
    except TMSAuthError as exc:
        raise HTTPException(status_code=401, detail="Invalid TMS API key") from exc
    except TMSNotFoundError as exc:
        raise HTTPException(status_code=404, detail="NDR not found for AWB") from exc
    except TMSError as exc:
        raise HTTPException(status_code=502, detail=exc.message) from exc

    return {"conversation_id": str(conv_id), "messages": replies}


@ops_router.post("/shipments/{awb}/takeover")
def set_ops_takeover(
    awb: str,
    payload: OpsTakeoverRequest,
    writeback_service: Annotated[WriteBackService, Depends(get_writeback)],
    x_tms_api_key: Annotated[str | None, Header()] = None,
) -> dict[str, Any]:
    shipment = writeback_service.set_human_takeover(
        awb,
        payload.active,
        api_key=x_tms_api_key,
        actor="ops_human",
    )
    return {
        "awb": shipment.awb,
        "status": shipment.status,
        "human_takeover": shipment.human_takeover,
    }


@ops_router.post("/shipments/{awb}/messages")
async def send_ops_message(
    awb: str,
    payload: OpsMessageRequest,
    db: Annotated[Session, Depends(get_db)],
    writeback_service: Annotated[WriteBackService, Depends(get_writeback)],
    orchestrator: Annotated[AgentOrchestrator, Depends(get_orchestrator)],
    x_tms_api_key: Annotated[str | None, Header()] = None,
) -> dict[str, Any]:
    tenant_hash = hash_tenant_key(x_tms_api_key)
    conv = _latest_conversation(db, tenant_hash, awb)
    if conv is None:
        raise HTTPException(status_code=404, detail="Conversation not found for shipment")

    if payload.sender == "customer":
        replies = await orchestrator.handle_customer_message(
            conv.id,
            payload.text,
            api_key=x_tms_api_key,
        )
        return {"replies": replies}

    shipment = db.scalar(
        select(Shipment).where(Shipment.tenant_hash == tenant_hash, Shipment.awb == awb)
    )
    if shipment is not None and not shipment.human_takeover:
        writeback_service.set_human_takeover(
            awb,
            True,
            api_key=x_tms_api_key,
            actor="ops_human",
            conversation_id=conv.id,
        )

    masked = mask_pii(payload.text)
    db.add(
        ConversationMessage(
            conversation_id=conv.id,
            role="ops_human",
            content=payload.text,
            masked_content=masked,
        )
    )
    append_event(
        db,
        tenant_hash=tenant_hash,
        awb=awb,
        event_type="message_sent",
        actor="ops_human",
        conversation_id=conv.id,
        payload={"text": masked},
    )
    db.commit()
    return {"replies": []}


@ops_router.post("/shipments/{awb}/reminder")
def send_ops_reminder(
    awb: str,
    db: Annotated[Session, Depends(get_db)],
    orchestrator: Annotated[AgentOrchestrator, Depends(get_orchestrator)],
    x_tms_api_key: Annotated[str | None, Header()] = None,
) -> dict[str, Any]:
    tenant_hash = hash_tenant_key(x_tms_api_key)
    conv = _latest_conversation(db, tenant_hash, awb)
    if conv is None:
        raise HTTPException(status_code=404, detail="Conversation not found for shipment")
    replies = orchestrator.send_reminder(conv.id, api_key=x_tms_api_key)
    return {"replies": replies}


@ops_router.post("/shipments/{awb}/actions", response_model=WriteBackResult)
async def execute_ops_action(
    awb: str,
    payload: OpsManualActionRequest,
    writeback_service: Annotated[WriteBackService, Depends(get_writeback)],
    x_tms_api_key: Annotated[str | None, Header()] = None,
) -> WriteBackResult:
    if payload.action == "reattempt":
        if not payload.date or not payload.slot:
            raise HTTPException(status_code=422, detail="date and slot are required")
        return await writeback_service.execute_reattempt(
            awb,
            payload.date,
            payload.slot,
            note=payload.note,
            api_key=x_tms_api_key,
            actor="ops_human",
            override_reason=payload.override_reason,
        )
    if payload.action == "address":
        if not payload.line1 or not payload.landmark or not payload.pincode:
            raise HTTPException(
                status_code=422,
                detail="line1, landmark, and pincode are required",
            )
        return await writeback_service.execute_address_update(
            awb,
            payload.line1,
            payload.landmark,
            payload.pincode,
            city=payload.city,
            api_key=x_tms_api_key,
            actor="ops_human",
            override_reason=payload.override_reason,
        )
    if payload.action == "prepaid":
        return await writeback_service.execute_payment_mode(
            awb,
            "prepaid",
            api_key=x_tms_api_key,
            actor="ops_human",
        )
    if payload.action == "rto":
        return await writeback_service.execute_rto(
            awb,
            payload.reason or "ops_override",
            api_key=x_tms_api_key,
            actor="ops_human",
        )
    return await writeback_service.execute_opt_out(
        awb,
        api_key=x_tms_api_key,
        actor="ops_human",
        trigger_text="ops_manual_opt_out",
    )


@ops_router.get("/resolved-tickets", response_model=ResolvedTicketsResponse)
def list_resolved_tickets(
    db: Annotated[Session, Depends(get_db)],
    search: Annotated[str | None, Query()] = None,
    action: Annotated[str | None, Query()] = None,
    language: Annotated[str | None, Query()] = None,
    brand: Annotated[str | None, Query()] = None,
    limit: Annotated[int, Query(ge=1, le=500)] = 300,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> ResolvedTicketsResponse:
    rows = list(
        db.scalars(
            select(EvalResolvedTicket).order_by(EvalResolvedTicket.conversation_id.asc())
        ).all()
    )
    total_all = len(rows)
    passed_all = sum(1 for r in rows if r.passed)
    rescued_all = sum(
        1 for r in rows if r.passed and r.action in ("reattempt", "address_update", "prepaid")
    )
    total_cost = round(sum(r.cost_inr for r in rows), 4)
    cost_per_rescued = round(total_cost / rescued_all, 4) if rescued_all > 0 else 0.0
    accuracy_pct = round((passed_all / total_all) * 100.0, 2) if total_all > 0 else 0.0

    def _breakdown(getter: Any) -> dict[str, ResolvedTicketBreakdownItem]:
        counts: dict[str, list[Any]] = defaultdict(lambda: [0, 0, 0.0])
        for r in rows:
            key = str(getter(r))
            counts[key][1] += 1
            counts[key][2] += float(r.cost_inr)
            if r.passed:
                counts[key][0] += 1
        return {
            key: ResolvedTicketBreakdownItem(
                passed=int(vals[0]),
                total=int(vals[1]),
                pct=round((vals[0] / vals[1]) * 100.0, 1) if vals[1] else 0.0,
                avg_cost_inr=round(vals[2] / vals[1], 4) if vals[1] else 0.0,
            )
            for key, vals in sorted(counts.items())
        }

    latencies = [r.latency_sec for r in rows if r.latency_sec > 0]
    median_latency_sec = round(statistics.median(latencies), 1) if latencies else None

    summary = ResolvedTicketSummary(
        total=total_all,
        passed=passed_all,
        failed=total_all - passed_all,
        accuracy_pct=accuracy_pct,
        rescued_count=rescued_all,
        total_cost_inr=total_cost,
        cost_per_rescued_inr=cost_per_rescued,
        median_latency_sec=median_latency_sec,
        by_action=_breakdown(lambda r: r.action),
        by_language=_breakdown(lambda r: r.language),
        by_brand=_breakdown(lambda r: r.brand),
    )
    facets = ResolvedTicketFacets(
        actions=sorted({r.action for r in rows}),
        languages=sorted({r.language for r in rows}),
        brands=sorted({r.brand for r in rows}),
    )

    needle = (search or "").strip().lower()
    matched: list[ResolvedTicketListItem] = []
    for r in rows:
        if action and r.action != action:
            continue
        if language and r.language != language:
            continue
        if brand and r.brand != brand:
            continue
        summary_line = _build_ticket_summary(r)
        if needle:
            turns = r.customer_turns if isinstance(r.customer_turns, list) else []
            haystack = " ".join(
                [
                    r.conversation_id,
                    r.awb,
                    r.brand,
                    r.reason_code,
                    r.action,
                    summary_line,
                    r.opening_message,
                    " ".join(str(t) for t in turns),
                ]
            ).lower()
            if needle not in haystack:
                continue
        matched.append(
            ResolvedTicketListItem(
                conversation_id=r.conversation_id,
                awb=r.awb,
                brand=r.brand,
                reason_code=r.reason_code,
                language=r.language,
                action=r.action,
                passed=r.passed,
                cost_inr=r.cost_inr,
                latency_sec=r.latency_sec,
                shipment_status=r.shipment_status,
                conv_status=r.conv_status,
                turn_count=len(r.customer_turns) if isinstance(r.customer_turns, list) else 0,
                summary_line=summary_line,
            )
        )

    return ResolvedTicketsResponse(
        items=matched[offset : offset + limit],
        total=len(matched),
        summary=summary,
        facets=facets,
    )


@ops_router.get("/resolved-tickets/{ticket_id}", response_model=ResolvedTicketDetail)
def get_resolved_ticket_detail(
    ticket_id: str,
    db: Annotated[Session, Depends(get_db)],
) -> ResolvedTicketDetail:
    ordered_ids = list(
        db.scalars(
            select(EvalResolvedTicket.conversation_id).order_by(
                EvalResolvedTicket.conversation_id.asc()
            )
        ).all()
    )
    ticket = db.get(EvalResolvedTicket, ticket_id)
    if ticket is None:
        ticket = db.scalar(
            select(EvalResolvedTicket).where(EvalResolvedTicket.awb == ticket_id).limit(1)
        )
    if ticket is None:
        raise HTTPException(status_code=404, detail="Resolved ticket not found")

    prev_id: str | None = None
    next_id: str | None = None
    try:
        idx = ordered_ids.index(ticket.conversation_id)
        if idx > 0:
            prev_id = ordered_ids[idx - 1]
        if idx < len(ordered_ids) - 1:
            next_id = ordered_ids[idx + 1]
    except ValueError:
        pass

    return ResolvedTicketDetail(
        conversation_id=ticket.conversation_id,
        awb=ticket.awb,
        brand=ticket.brand,
        reason_code=ticket.reason_code,
        language=ticket.language,
        action=ticket.action,
        passed=ticket.passed,
        failure_reason=ticket.failure_reason,
        latency_sec=ticket.latency_sec,
        input_tokens=ticket.input_tokens,
        output_tokens=ticket.output_tokens,
        cost_inr=ticket.cost_inr,
        opening_message=ticket.opening_message,
        customer_turns=list(ticket.customer_turns) if isinstance(ticket.customer_turns, list) else [],
        agent_replies=list(ticket.agent_replies) if isinstance(ticket.agent_replies, list) else [],
        writes=list(ticket.writes) if isinstance(ticket.writes, list) else [],
        conv_status=ticket.conv_status,
        shipment_status=ticket.shipment_status,
        gold=dict(ticket.gold) if isinstance(ticket.gold, dict) else {},
        summary_line=_build_ticket_summary(ticket),
        prev_id=prev_id,
        next_id=next_id,
    )


@ops_router.get("/llm-quota", response_model=LLMQuotaStatus)
def get_llm_quota(
    tracker: Annotated[LLMQuotaTracker, Depends(get_llm_quota_tracker)],
) -> LLMQuotaStatus:
    return tracker.get_status()


@ops_router.put("/llm-quota", response_model=LLMQuotaStatus)
def calibrate_llm_quota(
    payload: LLMQuotaCalibrationRequest,
    tracker: Annotated[LLMQuotaTracker, Depends(get_llm_quota_tracker)],
) -> LLMQuotaStatus:
    return tracker.set_daily_used(payload.daily_used)


@ops_router.get("/brands", response_model=list[BrandPolicy])
def get_brand_configs(db: Annotated[Session, Depends(get_db)]) -> list[BrandPolicy]:
    return list_brand_policies(db)


@ops_router.put("/brands/{brand}", response_model=BrandPolicy)
def update_brand_config(
    brand: str,
    payload: BrandConfigUpdateRequest,
    db: Annotated[Session, Depends(get_db)],
) -> BrandPolicy:
    try:
        return upsert_brand_config(
            db,
            brand=brand,
            tone=payload.tone,
            allowed_actions=payload.allowed_actions,
            languages=payload.languages,
        )
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from exc


class SafetyPreviewRequest(BaseModel):
    text: str = Field(min_length=1, max_length=2000)


class SafetyPreviewResponse(BaseModel):
    original: str
    masked: str
    pii_detected: bool
    redactions: list[str]
    opt_out_triggered: bool
    prohibited_promise: bool
    detected_language: LanguageCode


class GlobalAuditEventItem(BaseModel):
    id: str
    awb: str
    event_type: str
    actor: str
    idempotency_key: str | None = None
    payload: dict[str, Any]
    occurred_at: datetime


class GlobalAuditEventsResponse(BaseModel):
    items: list[GlobalAuditEventItem]
    total: int
    event_types: list[str]
    actors: list[str]


@ops_router.post("/safety/preview", response_model=SafetyPreviewResponse)
def preview_safety_guards(payload: SafetyPreviewRequest) -> SafetyPreviewResponse:
    original = payload.text
    masked = mask_pii(original)
    redactions: list[str] = []
    for tag in ("[PHONE]", "[EMAIL]", "[ID]", "[REDACTED]"):
        if tag in masked and tag not in original:
            redactions.append(tag)
    return SafetyPreviewResponse(
        original=original,
        masked=masked,
        pii_detected=masked != original,
        redactions=redactions,
        opt_out_triggered=is_opt_out_message(original),
        prohibited_promise=contains_prohibited_promise(original),
        detected_language=detect_message_language(original, "en"),
    )


@ops_router.get("/events", response_model=GlobalAuditEventsResponse)
def list_global_audit_events(
    db: Annotated[Session, Depends(get_db)],
    awb: Annotated[str | None, Query()] = None,
    event_type: Annotated[str | None, Query()] = None,
    actor: Annotated[str | None, Query()] = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 80,
) -> GlobalAuditEventsResponse:
    all_event_types = sorted(
        {t for t in db.scalars(select(ShipmentEvent.event_type).distinct()).all() if t}
    )
    all_actors = sorted(
        {a for a in db.scalars(select(ShipmentEvent.actor).distinct()).all() if a}
    )
    stmt = select(ShipmentEvent)
    if awb and awb.strip():
        needle = f"%{awb.strip()}%"
        stmt = stmt.where(ShipmentEvent.awb.ilike(needle))
    if event_type:
        stmt = stmt.where(ShipmentEvent.event_type == event_type)
    if actor:
        stmt = stmt.where(ShipmentEvent.actor == actor)
    count_stmt = select(func.count()).select_from(stmt.subquery())
    total = int(db.scalar(count_stmt) or 0)
    rows = list(
        db.scalars(
            stmt.order_by(ShipmentEvent.occurred_at.desc(), ShipmentEvent.id.desc()).limit(limit)
        ).all()
    )
    return GlobalAuditEventsResponse(
        items=[
            GlobalAuditEventItem(
                id=str(row.id),
                awb=row.awb,
                event_type=row.event_type,
                actor=row.actor,
                idempotency_key=row.idempotency_key,
                payload=row.payload if isinstance(row.payload, dict) else {},
                occurred_at=row.occurred_at,
            )
            for row in rows
        ],
        total=total,
        event_types=all_event_types,
        actors=all_actors,
    )


@webhook_router.post("/tms")
def receive_tms_webhook(
    event: NDREvent,
    writeback_service: Annotated[WriteBackService, Depends(get_writeback)],
    x_tms_api_key: Annotated[str | None, Header()] = None,
) -> dict[str, Any]:
    shipment = writeback_service.upsert_shipment_from_ndr(
        event,
        api_key=x_tms_api_key,
        source="webhook",
    )
    return {"ok": True, "awb": shipment.awb}
