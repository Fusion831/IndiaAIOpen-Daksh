from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel

from app.tms.client import TMSClient
from app.tms.exceptions import TMSAuthError, TMSError, TMSNotFoundError

router = APIRouter(prefix="/api/eval", tags=["eval"])


class EvalMessage(BaseModel):
    text: str


class EvalStartConversationRequest(BaseModel):
    awb: str
    tms_api_key: str


class EvalStartConversationResponse(BaseModel):
    conversation_id: str
    messages: list[EvalMessage]


class EvalDeliverMessageRequest(BaseModel):
    text: str


class EvalDeliverMessageResponse(BaseModel):
    messages: list[EvalMessage]


def get_tms_client(request: Request) -> TMSClient:
    return request.app.state.tms_client


@router.post("/conversations", response_model=EvalStartConversationResponse)
async def start_eval_conversation(
    payload: EvalStartConversationRequest,
    tms_client: Annotated[TMSClient, Depends(get_tms_client)],
) -> EvalStartConversationResponse:
    """
    Starts an automated evaluation conversation for the shipment's NDR by reading it
    from the TMS sandbox using the caller-provided tms_api_key (M2 integration complete).

    Components that must be built beforehand to complete this endpoint:
    - M3 Conversation Agent orchestrator: generates the opening message tailored to the
      NDR failure reason, brand configuration, and customer language (English, Hinglish,
      Hindi, or Tamil).
    - M4 Conversation and timeline persistence/services: creates and stores the
      conversation_id, shipment AWB, tenant API key reference, conversation state, and
      per-shipment timeline events.
    - M6 Safety layer: masks customer PII in LLM prompts/logs and enforces opt-out rules.
    """
    try:
        ndr_event = await tms_client.get_ndr_by_awb(
            payload.awb,
            api_key=payload.tms_api_key,
        )
    except TMSAuthError as exc:
        raise HTTPException(status_code=401, detail="Invalid TMS API key") from exc
    except TMSNotFoundError as exc:
        raise HTTPException(status_code=404, detail="NDR not found for AWB") from exc
    except TMSError as exc:
        raise HTTPException(status_code=502, detail=exc.message) from exc

    if ndr_event is None:
        raise HTTPException(status_code=404, detail="NDR not found for AWB")

    raise HTTPException(
        status_code=501,
        detail="Conversation orchestration requires M3/M4/M6 components.",
    )


@router.post(
    "/conversations/{conversation_id}/messages",
    response_model=EvalDeliverMessageResponse,
)
async def deliver_eval_message(
    conversation_id: str,
    payload: EvalDeliverMessageRequest,
) -> EvalDeliverMessageResponse:
    """
    Delivers one customer message for an active evaluation conversation and returns the
    agent's replies after completing any required TMS write-back.

    Components that must be built beforehand to complete this endpoint:
    - M3 Conversation Agent turn handler: processes English, Hinglish, Hindi, and Tamil
      turns, extracts structured outcomes (re-attempt slot, address + pincode check,
      landmark, prepaid switch, refusal/abuse handling), and confirms back to the customer.
    - M4 Write-back and timeline services: loads the stored conversation state and tenant
      tms_api_key by conversation_id, executes idempotent write-backs via TMSClient, and
      records every event in the shipment timeline.
    - M6 Safety layer: detects STOP opt-out requests, masks PII in prompts/logs, and
      prevents promises of refunds, discounts, or free delivery.
    """
    _ = (conversation_id, payload.text)
    raise HTTPException(
        status_code=501,
        detail="Conversation message handling requires M3/M4/M6 components.",
    )
