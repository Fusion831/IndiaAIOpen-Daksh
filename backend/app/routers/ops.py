import re
import statistics
from datetime import datetime
from typing import Annotated, Any, Literal

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request
from pydantic import BaseModel, Field
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.agent.orchestrator import AgentOrchestrator
from app.agent.safety import mask_pii
from app.agent.schemas import LanguageCode
from app.db.models import Conversation, ConversationMessage, Shipment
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
    x_tms_api_key: Annotated[str | None, Header()] = None,
) -> OpsMetricsResponse:
    tenant_hash = hash_tenant_key(x_tms_api_key)
    shipments = list(
        db.scalars(select(Shipment).where(Shipment.tenant_hash == tenant_hash)).all()
    )
    conversations = list(
        db.scalars(select(Conversation).where(Conversation.tenant_hash == tenant_hash)).all()
    )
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
    x_tms_api_key: Annotated[str | None, Header()] = None,
) -> OpsShipmentsResponse:
    tenant_hash = hash_tenant_key(x_tms_api_key)
    all_shipments = list(
        db.scalars(
            select(Shipment)
            .where(Shipment.tenant_hash == tenant_hash)
            .order_by(Shipment.updated_at.desc())
        ).all()
    )
    facets = OpsFilterFacets(
        brands=sorted({s.brand for s in all_shipments if s.brand}),
        reason_codes=sorted({s.reason_code for s in all_shipments if s.reason_code}),
        statuses=sorted({s.status for s in all_shipments if s.status}),
    )

    stmt = select(Shipment).where(Shipment.tenant_hash == tenant_hash)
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
        db.scalars(
            select(Conversation)
            .where(Conversation.tenant_hash == tenant_hash)
            .order_by(Conversation.created_at.desc())
        ).all()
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
    x_tms_api_key: Annotated[str | None, Header()] = None,
) -> OpsShipmentDetailResponse:
    tenant_hash = hash_tenant_key(x_tms_api_key)
    shipment = db.scalar(
        select(Shipment).where(Shipment.tenant_hash == tenant_hash, Shipment.awb == awb)
    )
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
