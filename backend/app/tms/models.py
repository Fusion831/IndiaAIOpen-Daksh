import re
from datetime import date, datetime, timedelta
from typing import Any, Literal
from zoneinfo import ZoneInfo

from pydantic import BaseModel, ConfigDict, Field

from app.tms.exceptions import TMSValidationError

IST = ZoneInfo("Asia/Kolkata")
DATE_PATTERN = re.compile(r"^\d{4}-\d{2}-\d{2}$")

ReattemptSlot = Literal["morning", "afternoon", "evening"]
PaymentMode = Literal["prepaid"]
NDRStatus = Literal["open", "closed"]


def validate_reattempt_date(date_str: str, *, today_ist: date | None = None) -> str:
    if not DATE_PATTERN.fullmatch(date_str):
        raise TMSValidationError("Reattempt date must use YYYY-MM-DD format")
    try:
        parsed = date.fromisoformat(date_str)
    except ValueError as exc:
        raise TMSValidationError(f"Invalid calendar date: {date_str}") from exc

    today = datetime.now(IST).date() if today_ist is None else today_ist
    max_date = today + timedelta(days=3)
    if parsed < today or parsed > max_date:
        raise TMSValidationError(
            f"Reattempt date must be between {today.isoformat()} and {max_date.isoformat()} IST"
        )
    if parsed.weekday() == 6:
        raise TMSValidationError("Reattempt date cannot be a Sunday")
    return parsed.isoformat()


class CreateTenantRequest(BaseModel):
    name: str


class CreateSyntheticNDRRequest(BaseModel):
    reason_code: str
    language: str
    customer_name: str


class ReattemptRequest(BaseModel):
    date: str
    slot: ReattemptSlot
    note: str | None = None

    def to_payload(self) -> dict[str, Any]:
        payload: dict[str, Any] = {"date": self.date, "slot": self.slot}
        if self.note is not None:
            payload["note"] = self.note
        return payload


class AddressUpdateRequest(BaseModel):
    line1: str
    landmark: str
    city: str
    pincode: str


class PaymentModeRequest(BaseModel):
    mode: PaymentMode = "prepaid"


class RTORequest(BaseModel):
    reason: str


class WebhookRegistrationRequest(BaseModel):
    url: str


class SandboxTenantResponse(BaseModel):
    model_config = ConfigDict(extra="allow")

    api_key: str | None = None
    key: str | None = None
    token: str | None = None
    name: str | None = None

    @property
    def resolved_api_key(self) -> str | None:
        return self.api_key or self.key or self.token


class NDREvent(BaseModel):
    model_config = ConfigDict(extra="allow")

    awb: str
    ndr_id: str | None = None
    status: str | None = None
    brand: str | None = None
    reason_code: str | None = None
    courier_remark: str | None = None
    attempt_no: int | None = None
    attempted_at: str | None = None
    payment_mode: str | None = None
    cod_amount: float | int | None = None
    customer: dict[str, Any] | None = None
    address: dict[str, Any] | None = None
    items: list[dict[str, Any]] | None = None


class NDRPageResponse(BaseModel):
    model_config = ConfigDict(extra="allow")

    next_page: int | None = None
    page: int | None = None
    per_page: int | None = None
    total: int | None = None
    items: list[NDREvent] | None = None
    ndrs: list[NDREvent] | None = None
    data: list[NDREvent] | None = None
    events: list[NDREvent] | None = None

    def get_events(self) -> list[NDREvent]:
        for candidate in (self.items, self.ndrs, self.data, self.events):
            if candidate is not None:
                return candidate
        return []


class ShipmentDetails(BaseModel):
    model_config = ConfigDict(extra="allow")

    awb: str | None = None
    status: str | None = None
    timeline: list[dict[str, Any]] = Field(default_factory=list)


class PincodeServiceability(BaseModel):
    model_config = ConfigDict(extra="allow")

    pincode: str | None = None
    serviceable: bool | None = None

    @property
    def is_serviceable(self) -> bool:
        if self.serviceable is not None:
            return bool(self.serviceable)
        extra = self.model_extra or {}
        if "is_serviceable" in extra:
            return bool(extra["is_serviceable"])
        return False


class TMSActionResponse(BaseModel):
    model_config = ConfigDict(extra="allow")
