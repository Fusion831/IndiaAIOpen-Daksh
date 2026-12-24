import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel

from app.agent.orchestrator import AgentOrchestrator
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


def get_orchestrator(request: Request) -> AgentOrchestrator:
    return request.app.state.agent_orchestrator


@router.post("/conversations", response_model=EvalStartConversationResponse)
async def start_eval_conversation(
    payload: EvalStartConversationRequest,
    orchestrator: Annotated[AgentOrchestrator, Depends(get_orchestrator)],
) -> EvalStartConversationResponse:
    try:
        conversation_id, replies = await orchestrator.start_conversation(
            payload.awb,
            api_key=payload.tms_api_key,
            source="eval",
        )
    except TMSAuthError as exc:
        raise HTTPException(status_code=401, detail="Invalid TMS API key") from exc
    except TMSNotFoundError as exc:
        raise HTTPException(status_code=404, detail="NDR not found for AWB") from exc
    except TMSError as exc:
        raise HTTPException(status_code=502, detail=exc.message) from exc

    return EvalStartConversationResponse(
        conversation_id=str(conversation_id),
        messages=[EvalMessage(text=text) for text in replies],
    )


@router.post(
    "/conversations/{conversation_id}/messages",
    response_model=EvalDeliverMessageResponse,
)
async def deliver_eval_message(
    conversation_id: str,
    payload: EvalDeliverMessageRequest,
    orchestrator: Annotated[AgentOrchestrator, Depends(get_orchestrator)],
) -> EvalDeliverMessageResponse:
    try:
        conv_uuid = uuid.UUID(conversation_id)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail="Conversation not found") from exc

    try:
        replies = await orchestrator.handle_customer_message(conv_uuid, payload.text)
    except LookupError as exc:
        raise HTTPException(status_code=404, detail="Conversation not found") from exc
    except TMSAuthError as exc:
        raise HTTPException(status_code=401, detail="Invalid TMS API key") from exc
    except TMSError as exc:
        raise HTTPException(status_code=502, detail=exc.message) from exc

    return EvalDeliverMessageResponse(
        messages=[EvalMessage(text=text) for text in replies],
    )
