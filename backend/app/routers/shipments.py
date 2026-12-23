from datetime import datetime
from typing import Annotated, Any

from fastapi import APIRouter, Depends, Header, HTTPException, Query, Request
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.models import Shipment
from app.db.session import get_db
from app.services.timeline import hash_tenant_key, list_shipment_events
from app.tms.client import TMSClient
from app.tms.exceptions import TMSAuthError, TMSError, TMSNotFoundError

router = APIRouter(prefix="/api/shipments", tags=["shipments"])


class TimelineEventItem(BaseModel):
    id: str
    awb: str
    conversation_id: str | None = None
    event_type: str
    actor: str
    idempotency_key: str | None = None
    payload: dict[str, Any]
    occurred_at: datetime


class ShipmentTimelineResponse(BaseModel):
    awb: str
    status: str | None = None
    human_takeover: bool | None = None
    opted_out: bool | None = None
    local_events: list[TimelineEventItem]
    tms_timeline: list[dict[str, Any]] | None = None


def get_tms_client(request: Request) -> TMSClient:
    return request.app.state.tms_client


@router.get("/{awb}/timeline", response_model=ShipmentTimelineResponse)
async def get_shipment_timeline(
    awb: str,
    db: Annotated[Session, Depends(get_db)],
    tms_client: Annotated[TMSClient, Depends(get_tms_client)],
    include_tms: Annotated[bool, Query()] = False,
    x_tms_api_key: Annotated[str | None, Header()] = None,
) -> ShipmentTimelineResponse:
    tenant_hash = hash_tenant_key(x_tms_api_key)
    shipment = db.scalar(
        select(Shipment).where(Shipment.tenant_hash == tenant_hash, Shipment.awb == awb)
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

    if shipment is None and not events and tms_timeline is None:
        raise HTTPException(status_code=404, detail="Shipment timeline not found")

    return ShipmentTimelineResponse(
        awb=awb,
        status=shipment.status if shipment is not None else None,
        human_takeover=shipment.human_takeover if shipment is not None else None,
        opted_out=shipment.opted_out if shipment is not None else None,
        local_events=[
            TimelineEventItem(
                id=str(event.id),
                awb=event.awb,
                conversation_id=str(event.conversation_id) if event.conversation_id else None,
                event_type=event.event_type,
                actor=event.actor,
                idempotency_key=event.idempotency_key,
                payload=event.payload,
                occurred_at=event.occurred_at,
            )
            for event in events
        ],
        tms_timeline=tms_timeline,
    )
