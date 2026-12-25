from typing import Literal

from pydantic import BaseModel

LanguageCode = Literal["en", "hinglish", "hi", "ta"]
TurnIntent = Literal[
    "reattempt",
    "address_update",
    "prepaid",
    "rto",
    "confirm_pending",
    "reject_pending",
    "no_promise",
    "close_politely",
    "redirect",
    "opt_out",
    "clarify",
]


class AgentTurnDecision(BaseModel):
    detected_language: LanguageCode
    intent: TurnIntent
    reply_text: str
    reattempt_date: str | None = None
    reattempt_day_offset: int | None = None
    reattempt_slot: Literal["morning", "afternoon", "evening"] | None = None
    reattempt_note: str | None = None
    address_line1: str | None = None
    address_landmark: str | None = None
    address_city: str | None = None
    address_pincode: str | None = None
    rto_reason: str | None = None


class LLMResult(BaseModel):
    decision: AgentTurnDecision
    input_tokens: int = 0
    output_tokens: int = 0
