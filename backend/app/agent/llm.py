import asyncio
from typing import Protocol

from google import genai
from google.genai import errors, types

from app.agent.schemas import AgentTurnDecision, LLMResult
from app.config import settings

RETRYABLE_LLM_CODES = frozenset({429, 500, 502, 503, 504})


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
    ) -> None:
        self._api_key = settings.gemini_api_key if api_key is None else api_key
        self._model = settings.gemini_model if model is None else model
        self._max_retries = max_retries
        self._client: genai.Client | None = None

    def _get_client(self) -> genai.Client:
        if self._client is None:
            if not self._api_key:
                raise RuntimeError("GEMINI_API_KEY is required for live Gemini calls")
            self._client = genai.Client(api_key=self._api_key)
        return self._client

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
            try:
                response = await client.aio.models.generate_content(
                    model=self._model,
                    contents=contents,
                    config=config,
                )
                break
            except errors.APIError as exc:
                if exc.code not in RETRYABLE_LLM_CODES or attempt >= self._max_retries - 1:
                    raise
                await asyncio.sleep(1.0 * (2**attempt))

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
