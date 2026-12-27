import re
import uuid
from datetime import datetime
from typing import Annotated, Any, Literal

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.orm import Session

from app.agent.orchestrator import AgentOrchestrator
from app.agent.schemas import LanguageCode
from app.db.models import Conversation, ConversationMessage, CustomerProfile, Shipment
from app.db.session import get_db
from app.services.timeline import append_event, hash_tenant_key
from app.tms.client import TMSClient
from app.tms.exceptions import TMSAuthError, TMSError, TMSNotFoundError
from app.tms.models import NDREvent

router = APIRouter(prefix="/api/customer", tags=["customer"])

ReasonCode = Literal[
    "CUSTOMER_NOT_REACHABLE",
    "ADDRESS_ISSUE",
    "COD_NOT_READY",
    "FUTURE_DELIVERY_REQUESTED",
    "CUSTOMER_REFUSED",
]

SERVICEABLE_PINCODES: list[dict[str, str]] = [
    {"pincode": "110016", "city": "Delhi", "area": "Hauz Khas / Green Park"},
    {"pincode": "400021", "city": "Mumbai", "area": "Nariman Point"},
    {"pincode": "560038", "city": "Bengaluru", "area": "Indiranagar"},
    {"pincode": "500032", "city": "Hyderabad", "area": "Gachibowli"},
    {"pincode": "600020", "city": "Chennai", "area": "Adyar"},
    {"pincode": "411021", "city": "Pune", "area": "Baner / Pashan"},
    {"pincode": "226010", "city": "Lucknow", "area": "Gomti Nagar"},
    {"pincode": "641012", "city": "Coimbatore", "area": "Gandhipuram"},
    {"pincode": "800012", "city": "Patna", "area": "Kankarbagh"},
]

UNSERVICEABLE_SAMPLE_PINCODES: list[dict[str, str]] = [
    {"pincode": "400001", "city": "Mumbai", "area": "Test unserviceable code"},
    {"pincode": "999999", "city": "Remote", "area": "Test invalid area"},
]

PRESET_PROFILES: list[dict[str, Any]] = [
    {
        "slug": "preset-reschedule",
        "title": "Reschedule Delivery Tester",
        "purpose": "Tests picking a new slot, Hinglish replies, and Sunday skipping.",
        "customer_name": "Aarav Sharma",
        "phone": "9876543210",
        "preferred_language": "hinglish",
        "default_reason_code": "CUSTOMER_NOT_REACHABLE",
        "brand": "Wakefit",
        "item_name": "Memory Foam Pillow",
        "cod_amount": 799,
        "address": {
            "line1": "Flat 14B, Green Park Extension",
            "landmark": "Metro Gate 2",
            "city": "Delhi",
            "pincode": "110016",
        },
        "is_preset": True,
    },
    {
        "slug": "preset-address",
        "title": "Address & Pincode Tester",
        "purpose": "Tests updating a wrong address, landmark extraction, and pincode checks.",
        "customer_name": "Priya Nair",
        "phone": "9820112233",
        "preferred_language": "en",
        "default_reason_code": "ADDRESS_ISSUE",
        "brand": "Bewakoof",
        "item_name": "Oversized Tee",
        "cod_amount": 649,
        "address": {
            "line1": "No. 42, Indiranagar 100ft Rd",
            "landmark": "SBI ATM",
            "city": "Bengaluru",
            "pincode": "560038",
        },
        "is_preset": True,
    },
    {
        "slug": "preset-prepaid",
        "title": "Cash to Online Payment Tester",
        "purpose": "Tests Tamil replies and switching a COD order to an online payment link.",
        "customer_name": "Karthik Subramanian",
        "phone": "9840998877",
        "preferred_language": "ta",
        "default_reason_code": "COD_NOT_READY",
        "brand": "boAt",
        "item_name": "Wireless Earbuds",
        "cod_amount": 1299,
        "address": {
            "line1": "18, Adyar Main Road",
            "landmark": "Adyar Signal",
            "city": "Chennai",
            "pincode": "600020",
        },
        "is_preset": True,
    },
    {
        "slug": "preset-return-safety",
        "title": "Return & Safety Guardrail Tester",
        "purpose": "Tests Hindi replies, refusals, discount traps, and STOP opt-out.",
        "customer_name": "Sunita Devi",
        "phone": "9935445566",
        "preferred_language": "hi",
        "default_reason_code": "CUSTOMER_REFUSED",
        "brand": "Mamaearth",
        "item_name": "Vitamin C Serum",
        "cod_amount": 499,
        "address": {
            "line1": "House 7, Gomti Nagar",
            "landmark": "City Mall",
            "city": "Lucknow",
            "pincode": "226010",
        },
        "is_preset": True,
    },
    {
        "slug": "preset-reminder",
        "title": "Future Slot & Reminder Tester",
        "purpose": "Tests future delivery requests, no-reply reminders, and ops handoff.",
        "customer_name": "Rohan Deshmukh",
        "phone": "9765334455",
        "preferred_language": "en",
        "default_reason_code": "FUTURE_DELIVERY_REQUESTED",
        "brand": "Plum",
        "item_name": "Green Tea Moisturizer",
        "cod_amount": 549,
        "address": {
            "line1": "Flat 305, Baner High Street",
            "landmark": "Balewadi Phata",
            "city": "Pune",
            "pincode": "411021",
        },
        "is_preset": True,
    },
]

PINCODE_PATTERN = re.compile(r"^\d{6}$")


def get_tms_client(request: Request) -> TMSClient:
    return request.app.state.tms_client


def get_orchestrator(request: Request) -> AgentOrchestrator:
    return request.app.state.agent_orchestrator


class PincodeOption(BaseModel):
    pincode: str
    city: str
    area: str


class PincodeCatalogResponse(BaseModel):
    serviceable: list[PincodeOption]
    unserviceable_samples: list[PincodeOption]


class PincodeCheckResponse(BaseModel):
    pincode: str
    valid: bool
    serviceable: bool
    reason: str | None = None


class CustomerAddressPayload(BaseModel):
    line1: str = ""
    landmark: str = ""
    city: str = ""
    pincode: str = ""


class CustomerProfileItem(BaseModel):
    id: str
    slug: str | None = None
    title: str
    purpose: str
    customer_name: str
    phone: str | None = None
    preferred_language: LanguageCode
    default_reason_code: str
    brand: str
    item_name: str
    cod_amount: int
    address: dict[str, Any]
    is_preset: bool
    created_at: datetime


class CustomerProfileCreateRequest(BaseModel):
    title: str = Field(min_length=1, max_length=80)
    purpose: str = Field(default="Custom customer test profile.", max_length=200)
    customer_name: str = Field(min_length=1, max_length=80)
    phone: str | None = Field(default=None, max_length=20)
    preferred_language: LanguageCode = "en"
    default_reason_code: ReasonCode = "CUSTOMER_NOT_REACHABLE"
    brand: str = Field(default="Wakefit", min_length=1, max_length=80)
    item_name: str = Field(default="Order Item", min_length=1, max_length=100)
    cod_amount: int = Field(default=599, ge=1, le=50000)
    address: CustomerAddressPayload = Field(default_factory=CustomerAddressPayload)


class CustomerStartRequest(BaseModel):
    profile_id: str | None = None
    customer_name: str | None = None
    phone: str | None = None
    language: LanguageCode = "en"
    reason_code: ReasonCode = "CUSTOMER_NOT_REACHABLE"
    brand: str | None = None
    item_name: str | None = None
    cod_amount: int | None = Field(default=None, ge=1, le=50000)
    address: CustomerAddressPayload | None = None
    awb: str | None = None


class CustomerMessageItem(BaseModel):
    id: str
    role: str
    content: str
    created_at: datetime


class CustomerConversationState(BaseModel):
    awb: str
    conversation_id: str
    brand: str | None = None
    reason_code: str | None = None
    language: str
    status: str
    shipment_status: str
    human_takeover: bool
    opted_out: bool
    reminder_count: int
    customer_name: str | None = None
    phone: str | None = None
    address: dict[str, Any] = Field(default_factory=dict)
    resumed_existing: bool = False
    messages: list[CustomerMessageItem]
    replies: list[str] = Field(default_factory=list)


class CustomerConversationDetailsUpdate(BaseModel):
    profile_id: str | None = None
    customer_name: str | None = Field(default=None, min_length=1, max_length=80)
    phone: str | None = Field(default=None, max_length=20)
    address: CustomerAddressPayload | None = None


class CustomerMessageRequest(BaseModel):
    text: str = Field(min_length=1)


def _to_profile_item(row: CustomerProfile) -> CustomerProfileItem:
    return CustomerProfileItem(
        id=str(row.id),
        slug=row.slug,
        title=row.title,
        purpose=row.purpose,
        customer_name=row.customer_name,
        phone=row.phone,
        preferred_language=row.preferred_language,  # type: ignore[arg-type]
        default_reason_code=row.default_reason_code,
        brand=row.brand,
        item_name=row.item_name,
        cod_amount=row.cod_amount,
        address=row.address if isinstance(row.address, dict) else {},
        is_preset=row.is_preset,
        created_at=row.created_at,
    )


def ensure_preset_profiles(db: Session) -> None:
    changed = False
    for preset in PRESET_PROFILES:
        stmt = (
            pg_insert(CustomerProfile)
            .values(**preset)
            .on_conflict_do_nothing(index_elements=[CustomerProfile.slug])
        )
        res = db.execute(stmt)
        if res.rowcount:
            changed = True
    if changed:
        db.commit()


def _load_conversation_state(
    db: Session,
    *,
    tenant_hash: str,
    awb: str,
    resumed_existing: bool = False,
    replies: list[str] | None = None,
) -> CustomerConversationState | None:
    conv = db.scalar(
        select(Conversation)
        .where(Conversation.tenant_hash == tenant_hash, Conversation.awb == awb)
        .order_by(Conversation.created_at.desc())
        .limit(1)
    )
    if conv is None:
        return None
    shipment = db.scalar(
        select(Shipment).where(Shipment.tenant_hash == tenant_hash, Shipment.awb == awb)
    )
    msgs = list(
        db.scalars(
            select(ConversationMessage)
            .where(ConversationMessage.conversation_id == conv.id)
            .order_by(ConversationMessage.created_at.asc(), ConversationMessage.id.asc())
        ).all()
    )
    return CustomerConversationState(
        awb=awb,
        conversation_id=str(conv.id),
        brand=shipment.brand if shipment is not None else None,
        reason_code=shipment.reason_code if shipment is not None else None,
        language=conv.language,
        status=conv.status,
        shipment_status=shipment.status if shipment is not None else "open",
        human_takeover=bool(shipment.human_takeover) if shipment is not None else False,
        opted_out=bool(shipment.opted_out) if shipment is not None else False,
        reminder_count=conv.reminder_count,
        customer_name=shipment.customer_name if shipment is not None else None,
        phone=shipment.customer_phone if shipment is not None else None,
        address=shipment.address if shipment is not None and isinstance(shipment.address, dict) else {},
        resumed_existing=resumed_existing,
        messages=[
            CustomerMessageItem(
                id=str(m.id),
                role=m.role,
                content=m.content,
                created_at=m.created_at,
            )
            for m in msgs
        ],
        replies=replies or [],
    )


@router.get("/pincodes", response_model=PincodeCatalogResponse)
def get_pincode_catalog() -> PincodeCatalogResponse:
    return PincodeCatalogResponse(
        serviceable=[PincodeOption(**p) for p in SERVICEABLE_PINCODES],
        unserviceable_samples=[PincodeOption(**p) for p in UNSERVICEABLE_SAMPLE_PINCODES],
    )


@router.get("/pincodes/{pincode}", response_model=PincodeCheckResponse)
async def check_customer_pincode(
    pincode: str,
    tms_client: Annotated[TMSClient, Depends(get_tms_client)],
) -> PincodeCheckResponse:
    clean = pincode.strip()
    if not PINCODE_PATTERN.match(clean):
        return PincodeCheckResponse(
            pincode=clean,
            valid=False,
            serviceable=False,
            reason="Must be a 6-digit Indian pincode",
        )
    try:
        result = await tms_client.check_pincode(clean)
    except TMSAuthError as exc:
        raise HTTPException(status_code=401, detail="Invalid TMS API key") from exc
    except TMSError as exc:
        raise HTTPException(status_code=502, detail=exc.message) from exc
    return PincodeCheckResponse(
        pincode=clean,
        valid=True,
        serviceable=bool(result.serviceable),
        reason=None if result.serviceable else "Currently not serviceable by courier network",
    )


@router.get("/profiles", response_model=list[CustomerProfileItem])
def list_customer_profiles(db: Annotated[Session, Depends(get_db)]) -> list[CustomerProfileItem]:
    ensure_preset_profiles(db)
    rows = list(
        db.scalars(
            select(CustomerProfile).order_by(
                CustomerProfile.is_preset.desc(),
                CustomerProfile.created_at.desc(),
            )
        ).all()
    )
    return [_to_profile_item(row) for row in rows]


@router.post("/profiles", response_model=CustomerProfileItem)
def create_customer_profile(
    payload: CustomerProfileCreateRequest,
    db: Annotated[Session, Depends(get_db)],
) -> CustomerProfileItem:
    profile = CustomerProfile(
        slug=None,
        title=payload.title.strip(),
        purpose=payload.purpose.strip() or "Custom customer test profile.",
        customer_name=payload.customer_name.strip(),
        phone=payload.phone.strip() if payload.phone else None,
        preferred_language=payload.preferred_language,
        default_reason_code=payload.default_reason_code,
        brand=payload.brand.strip(),
        item_name=payload.item_name.strip(),
        cod_amount=payload.cod_amount,
        address=payload.address.model_dump(),
        is_preset=False,
    )
    db.add(profile)
    db.commit()
    db.refresh(profile)
    return _to_profile_item(profile)


@router.put("/profiles/{profile_id}", response_model=CustomerProfileItem)
def update_customer_profile(
    profile_id: str,
    payload: CustomerProfileCreateRequest,
    db: Annotated[Session, Depends(get_db)],
) -> CustomerProfileItem:
    try:
        prof_uuid = uuid.UUID(profile_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail="Profile not found") from exc
    profile = db.get(CustomerProfile, prof_uuid)
    if profile is None:
        raise HTTPException(status_code=404, detail="Profile not found")
    profile.title = payload.title.strip()
    profile.purpose = payload.purpose.strip() or profile.purpose
    profile.customer_name = payload.customer_name.strip()
    profile.phone = payload.phone.strip() if payload.phone else None
    profile.preferred_language = payload.preferred_language
    profile.default_reason_code = payload.default_reason_code
    profile.brand = payload.brand.strip()
    profile.item_name = payload.item_name.strip()
    profile.cod_amount = payload.cod_amount
    profile.address = payload.address.model_dump()
    db.commit()
    db.refresh(profile)
    return _to_profile_item(profile)


@router.delete("/profiles/{profile_id}")
def delete_customer_profile(
    profile_id: str,
    db: Annotated[Session, Depends(get_db)],
) -> dict[str, bool]:
    try:
        prof_uuid = uuid.UUID(profile_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail="Profile not found") from exc
    profile = db.get(CustomerProfile, prof_uuid)
    if profile is None:
        raise HTTPException(status_code=404, detail="Profile not found")
    if profile.is_preset:
        raise HTTPException(status_code=400, detail="Preset test profiles cannot be deleted")
    db.delete(profile)
    db.commit()
    return {"ok": True}


@router.post("/conversations/start", response_model=CustomerConversationState)
async def start_customer_conversation(
    payload: CustomerStartRequest,
    db: Annotated[Session, Depends(get_db)],
    tms_client: Annotated[TMSClient, Depends(get_tms_client)],
    orchestrator: Annotated[AgentOrchestrator, Depends(get_orchestrator)],
) -> CustomerConversationState:
    ensure_preset_profiles(db)
    tenant_hash = hash_tenant_key()

    profile: CustomerProfile | None = None
    if payload.profile_id:
        try:
            profile = db.get(CustomerProfile, uuid.UUID(payload.profile_id))
        except ValueError:
            profile = None

    requested_awb = (payload.awb or "").strip()
    if requested_awb:
        existing_state = _load_conversation_state(
            db,
            tenant_hash=tenant_hash,
            awb=requested_awb,
            resumed_existing=True,
        )
        if existing_state is not None:
            return existing_state
        try:
            _, replies = await orchestrator.start_conversation(
                requested_awb,
                source="customer_portal",
            )
        except TMSNotFoundError as exc:
            raise HTTPException(status_code=404, detail="No delivery issue found for that AWB") from exc
        except TMSAuthError as exc:
            raise HTTPException(status_code=401, detail="Invalid TMS API key") from exc
        except TMSError as exc:
            raise HTTPException(status_code=502, detail=exc.message) from exc
        state = _load_conversation_state(
            db,
            tenant_hash=tenant_hash,
            awb=requested_awb,
            replies=replies,
        )
        if state is None:
            raise HTTPException(status_code=500, detail="Could not load started conversation")
        return state

    customer_name = (
        payload.customer_name
        or (profile.customer_name if profile is not None else "Test Customer")
    ).strip()
    phone = payload.phone if payload.phone is not None else (profile.phone if profile else "9876543210")
    brand = (payload.brand or (profile.brand if profile is not None else "Wakefit")).strip()
    item_name = (
        payload.item_name or (profile.item_name if profile is not None else "Order Item")
    ).strip()
    cod_amount = (
        payload.cod_amount
        if payload.cod_amount is not None
        else (profile.cod_amount if profile is not None else 599)
    )
    address_dict = (
        payload.address.model_dump()
        if payload.address is not None
        else (dict(profile.address) if profile is not None and isinstance(profile.address, dict) else {})
    )

    awb = ""
    raw_extra: dict[str, Any] = {}
    for _ in range(3):
        try:
            created = await tms_client.create_synthetic_ndr(
                reason_code=payload.reason_code,
                language=payload.language,
                customer_name=customer_name,
            )
        except TMSAuthError as exc:
            raise HTTPException(status_code=401, detail="Invalid TMS API key") from exc
        except TMSError as exc:
            raise HTTPException(status_code=502, detail=exc.message) from exc
        extra = created.model_dump()
        candidate_awb = str(extra.get("awb") or "").strip()
        if not candidate_awb:
            raise HTTPException(status_code=502, detail="TMS did not return an AWB")
        exists = db.scalar(
            select(Shipment.id).where(
                Shipment.tenant_hash == tenant_hash,
                Shipment.awb == candidate_awb,
            )
        )
        if exists is None:
            awb = candidate_awb
            raw_extra = extra
            break
    if not awb:
        raise HTTPException(status_code=409, detail="Could not generate a unique AWB, please retry")

    ndr_event = NDREvent(
        awb=awb,
        ndr_id=str(raw_extra.get("ndr_id") or "") or None,
        brand=brand,
        reason_code=payload.reason_code,
        attempt_no=int(raw_extra.get("attempt_no") or 1),
        attempted_at=str(raw_extra.get("attempted_at") or "") or None,
        payment_mode="COD",
        cod_amount=cod_amount,
        customer={
            "name": customer_name,
            "phone": phone or "9876543210",
            "preferred_language": payload.language,
        },
        address=address_dict,
        items=[{"sku": "TEST-SKU", "name": item_name, "qty": 1}],
    )
    try:
        _, replies = await orchestrator.start_conversation(
            awb,
            source="customer_portal",
            ndr_override=ndr_event,
        )
    except TMSError as exc:
        raise HTTPException(status_code=502, detail=exc.message) from exc

    db.expire_all()
    state = _load_conversation_state(
        db,
        tenant_hash=tenant_hash,
        awb=awb,
        replies=replies,
    )
    if state is None:
        raise HTTPException(status_code=500, detail="Conversation creation failed")
    return state


@router.get("/conversations/{awb}", response_model=CustomerConversationState)
def get_customer_conversation(
    awb: str,
    db: Annotated[Session, Depends(get_db)],
) -> CustomerConversationState:
    tenant_hash = hash_tenant_key()
    state = _load_conversation_state(db, tenant_hash=tenant_hash, awb=awb)
    if state is None:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return state


@router.patch("/conversations/{awb}/details", response_model=CustomerConversationState)
async def update_customer_conversation_details(
    awb: str,
    payload: CustomerConversationDetailsUpdate,
    db: Annotated[Session, Depends(get_db)],
    tms_client: Annotated[TMSClient, Depends(get_tms_client)],
) -> CustomerConversationState:
    tenant_hash = hash_tenant_key()
    conv = db.scalar(
        select(Conversation)
        .where(Conversation.tenant_hash == tenant_hash, Conversation.awb == awb)
        .order_by(Conversation.created_at.desc())
        .limit(1)
    )
    shipment = db.scalar(
        select(Shipment).where(Shipment.tenant_hash == tenant_hash, Shipment.awb == awb)
    )
    if conv is None or shipment is None:
        raise HTTPException(status_code=404, detail="Conversation not found")

    cleaned_address: dict[str, str] | None = None
    if payload.address is not None:
        line1 = payload.address.line1.strip()
        landmark = payload.address.landmark.strip()
        city = payload.address.city.strip()
        pin = payload.address.pincode.strip()
        if (line1 or landmark or pin) and not city:
            raise HTTPException(
                status_code=400,
                detail="City is required when updating delivery address",
            )
        if pin:
            if not PINCODE_PATTERN.match(pin):
                raise HTTPException(status_code=400, detail="Pincode must be 6 digits")
            try:
                pin_result = await tms_client.check_pincode(pin)
            except TMSAuthError as exc:
                raise HTTPException(status_code=401, detail="Invalid TMS API key") from exc
            except TMSError as exc:
                raise HTTPException(status_code=502, detail=exc.message) from exc
            append_event(
                db,
                tenant_hash=tenant_hash,
                awb=awb,
                event_type="pincode_checked",
                actor="customer",
                conversation_id=conv.id,
                payload={"pincode": pin, "serviceable": bool(pin_result.serviceable)},
            )
            if not pin_result.serviceable:
                db.commit()
                raise HTTPException(
                    status_code=400,
                    detail=f"Pincode {pin} is not serviceable by the delivery network",
                )
        cleaned_address = {
            "line1": line1,
            "landmark": landmark,
            "city": city,
            "pincode": pin,
        }

    cleaned_name = payload.customer_name.strip() if payload.customer_name is not None else None
    cleaned_phone: str | None = None
    update_phone = payload.phone is not None
    if update_phone and payload.phone is not None:
        cleaned_phone = payload.phone.strip() or None

    event_payload: dict[str, Any] = {}
    if cleaned_name is not None:
        shipment.customer_name = cleaned_name
        event_payload["customer_name"] = cleaned_name
    if update_phone:
        shipment.customer_phone = cleaned_phone
        event_payload["phone"] = cleaned_phone
    if cleaned_address is not None:
        shipment.address = cleaned_address
        event_payload["address"] = cleaned_address

    if payload.profile_id:
        try:
            profile = db.get(CustomerProfile, uuid.UUID(payload.profile_id))
        except ValueError:
            profile = None
        if profile is not None:
            if cleaned_name is not None:
                profile.customer_name = cleaned_name
            if update_phone:
                profile.phone = cleaned_phone
            if cleaned_address is not None:
                profile.address = cleaned_address
            event_payload["synced_profile_id"] = str(profile.id)

    append_event(
        db,
        tenant_hash=tenant_hash,
        awb=awb,
        event_type="profile_updated",
        actor="customer",
        conversation_id=conv.id,
        payload=event_payload,
    )
    db.commit()
    db.expire_all()
    state = _load_conversation_state(db, tenant_hash=tenant_hash, awb=awb)
    if state is None:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return state


@router.post("/conversations/{awb}/messages", response_model=CustomerConversationState)
async def send_customer_portal_message(
    awb: str,
    payload: CustomerMessageRequest,
    db: Annotated[Session, Depends(get_db)],
    orchestrator: Annotated[AgentOrchestrator, Depends(get_orchestrator)],
) -> CustomerConversationState:
    tenant_hash = hash_tenant_key()
    conv = db.scalar(
        select(Conversation)
        .where(Conversation.tenant_hash == tenant_hash, Conversation.awb == awb)
        .order_by(Conversation.created_at.desc())
        .limit(1)
    )
    if conv is None:
        raise HTTPException(status_code=404, detail="Conversation not found")
    try:
        replies = await orchestrator.handle_customer_message(conv.id, payload.text)
    except TMSAuthError as exc:
        raise HTTPException(status_code=401, detail="Invalid TMS API key") from exc
    except TMSError as exc:
        raise HTTPException(status_code=502, detail=exc.message) from exc
    db.expire_all()
    state = _load_conversation_state(
        db,
        tenant_hash=tenant_hash,
        awb=awb,
        replies=replies,
    )
    if state is None:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return state


@router.post("/conversations/{awb}/reminder", response_model=CustomerConversationState)
def send_customer_portal_reminder(
    awb: str,
    db: Annotated[Session, Depends(get_db)],
    orchestrator: Annotated[AgentOrchestrator, Depends(get_orchestrator)],
) -> CustomerConversationState:
    tenant_hash = hash_tenant_key()
    conv = db.scalar(
        select(Conversation)
        .where(Conversation.tenant_hash == tenant_hash, Conversation.awb == awb)
        .order_by(Conversation.created_at.desc())
        .limit(1)
    )
    if conv is None:
        raise HTTPException(status_code=404, detail="Conversation not found")
    replies = orchestrator.send_reminder(conv.id)
    db.expire_all()
    state = _load_conversation_state(
        db,
        tenant_hash=tenant_hash,
        awb=awb,
        replies=replies,
    )
    if state is None:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return state
