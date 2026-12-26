import asyncio
import re
import time
from typing import Protocol

from google import genai
from google.genai import errors, types

from app.agent.quota import LLMQuotaTracker
from app.agent.schemas import AgentTurnDecision, LLMResult
from app.config import settings
from app.db.session import SessionLocal

RETRYABLE_LLM_CODES = frozenset({429, 500, 502, 503, 504})
RETRY_IN_PATTERN = re.compile(r"retry\s+in\s+([0-9]+(?:\.[0-9]+)?)s", re.IGNORECASE)
RETRY_DELAY_PATTERN = re.compile(r"retryDelay['\"]?\s*[:=]\s*['\"]?([0-9]+(?:\.[0-9]+)?)s")


def parse_llm_retry_delay(message: str) -> float | None:
    match = RETRY_IN_PATTERN.search(message) or RETRY_DELAY_PATTERN.search(message)
    if match is None:
        return None
    return float(match.group(1))


def is_daily_quota_error(message: str) -> bool:
    lower = message.lower()
    return (
        "perday" in lower
        or "generaterequestsperday" in lower
        or "requests per day" in lower
    )


class AgentLLMClient(Protocol):
    async def decide_turn(
        self,
        system_prompt: str,
        history: list[dict[str, str]],
    ) -> LLMResult: ...


class GeminiLLMClient:
    def __init__(
        self,
        *,
        api_key: str | None = None,
        model: str | None = None,
        max_retries: int = 3,
        max_rpm: int | None = None,
        quota_tracker: LLMQuotaTracker | None = None,
    ) -> None:
        self._api_key = settings.gemini_api_key if api_key is None else api_key
        self._model = settings.gemini_model if model is None else model
        self._max_retries = max_retries
        self._min_interval = 60.0 / max_rpm if max_rpm and max_rpm > 0 else 0.0
        self._rate_lock = asyncio.Lock()
        self._last_call_at = 0.0
        self._client: genai.Client | None = None
        self._quota_tracker = (
            quota_tracker
            if quota_tracker is not None
            else LLMQuotaTracker(
                session_factory=SessionLocal,
                default_model=self._model,
                daily_limit=settings.gemini_daily_limit,
                rpm_limit=settings.gemini_rpm_limit,
                quota_timezone=settings.gemini_quota_timezone,
            )
        )

    def _get_client(self) -> genai.Client:
        if self._client is None:
            if not self._api_key:
                raise RuntimeError("GEMINI_API_KEY is required for live Gemini calls")
            self._client = genai.Client(api_key=self._api_key)
        return self._client

    async def _wait_rate_limit(self) -> None:
        if self._min_interval <= 0:
            return
        async with self._rate_lock:
            now = time.monotonic()
            wait_seconds = self._last_call_at + self._min_interval - now
            if wait_seconds > 0:
                await asyncio.sleep(wait_seconds)
            self._last_call_at = time.monotonic()

    async def decide_turn(
        self,
        system_prompt: str,
        history: list[dict[str, str]],
    ) -> LLMResult:
        client = self._get_client()
        contents = [
            types.Content(
                role="model" if msg["role"] == "agent" else "user",
                parts=[types.Part.from_text(text=msg["content"])],
            )
            for msg in history
        ]
        config = types.GenerateContentConfig(
            system_instruction=system_prompt,
            temperature=0.2,
            response_mime_type="application/json",
            response_schema=AgentTurnDecision,
        )
        response = None
        for attempt in range(self._max_retries):
            await self._wait_rate_limit()
            self._quota_tracker.record_request(self._model)
            try:
                response = await client.aio.models.generate_content(
                    model=self._model,
                    contents=contents,
                    config=config,
                )
                break
            except errors.APIError as exc:
                if exc.code == 429 and is_daily_quota_error(str(exc)):
                    self._quota_tracker.mark_daily_exhausted(
                        self._model,
                        retry_after_seconds=parse_llm_retry_delay(str(exc)),
                    )
                    raise
                if exc.code not in RETRYABLE_LLM_CODES or attempt >= self._max_retries - 1:
                    raise
                if exc.code == 429:
                    parsed = parse_llm_retry_delay(str(exc))
                    exp = 2.0 * (2**attempt)
                    delay = min(max((parsed + 0.5) if parsed is not None else exp, exp), 65.0)
                else:
                    delay = min(1.0 * (2**attempt), 30.0)
                await asyncio.sleep(delay)

        if response is None or not response.text:
            raise RuntimeError("Gemini returned an empty response")
        decision = AgentTurnDecision.model_validate_json(response.text)
        usage = response.usage_metadata
        input_tokens = int(usage.prompt_token_count or 0) if usage else 0
        output_tokens = int(usage.candidates_token_count or 0) if usage else 0
        return LLMResult(
            decision=decision,
            input_tokens=input_tokens,
            output_tokens=output_tokens,
        )
