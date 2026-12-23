import asyncio
import logging
from collections.abc import Awaitable, Callable
from datetime import date
from types import TracebackType
from typing import Any, Self

import httpx
from pydantic import ValidationError

from app.config import settings
from app.tms.exceptions import (
    TMSAuthError,
    TMSConfigError,
    TMSConflictError,
    TMSError,
    TMSNotFoundError,
    TMSRateLimitError,
    TMSServerError,
    TMSTransportError,
    TMSUnserviceablePincodeError,
    TMSValidationError,
)
from app.tms.idempotency import (
    generate_deterministic_idempotency_key,
    generate_unique_idempotency_key,
)
from app.tms.models import (
    AddressUpdateRequest,
    CreateSyntheticNDRRequest,
    CreateTenantRequest,
    NDREvent,
    NDRPageResponse,
    NDRStatus,
    PaymentMode,
    PaymentModeRequest,
    PincodeServiceability,
    ReattemptRequest,
    ReattemptSlot,
    RTORequest,
    SandboxTenantResponse,
    ShipmentDetails,
    TMSActionResponse,
    WebhookRegistrationRequest,
    validate_reattempt_date,
)
from app.tms.rate_limiter import PerKeyRateLimiter
from app.tms.retry import (
    compute_backoff_delay,
    default_jitter,
    is_retryable_status,
    parse_retry_after,
)

logger = logging.getLogger(__name__)


class TMSClient:
    def __init__(
        self,
        *,
        base_url: str | None = None,
        default_api_key: str | None = None,
        timeout_seconds: float | None = None,
        max_retries: int | None = None,
        backoff_base_seconds: float | None = None,
        backoff_max_seconds: float | None = None,
        rate_limiter: PerKeyRateLimiter | None = None,
        http_client: httpx.AsyncClient | None = None,
        sleeper: Callable[[float], Awaitable[None]] = asyncio.sleep,
        jitter_fn: Callable[[float], float] | None = default_jitter,
    ) -> None:
        resolved_base_url = (base_url if base_url is not None else settings.tms_base_url).rstrip("/")
        if not resolved_base_url:
            raise TMSConfigError("TMS base URL is required")

        self._base_url = resolved_base_url
        self._default_api_key = (
            settings.tms_api_key if default_api_key is None else default_api_key
        )
        self._timeout_seconds = (
            settings.tms_timeout_seconds if timeout_seconds is None else timeout_seconds
        )
        self._max_retries = settings.tms_max_retries if max_retries is None else max_retries
        self._backoff_base_seconds = (
            settings.tms_backoff_base_seconds
            if backoff_base_seconds is None
            else backoff_base_seconds
        )
        self._backoff_max_seconds = (
            settings.tms_backoff_max_seconds
            if backoff_max_seconds is None
            else backoff_max_seconds
        )
        self._rate_limiter = rate_limiter or PerKeyRateLimiter(
            max_requests=settings.tms_rate_limit_per_minute,
            window_seconds=settings.tms_rate_limit_window_seconds,
        )
        self._sleeper = sleeper
        self._jitter_fn = jitter_fn
        self._owns_client = http_client is None
        self._http_client = http_client or httpx.AsyncClient(
            base_url=self._base_url,
            timeout=self._timeout_seconds,
        )

    async def __aenter__(self) -> Self:
        return self

    async def __aexit__(
        self,
        exc_type: type[BaseException] | None,
        exc: BaseException | None,
        tb: TracebackType | None,
    ) -> None:
        await self.aclose()

    async def aclose(self) -> None:
        if self._owns_client:
            await self._http_client.aclose()

    @staticmethod
    def _parse_response_body(response: httpx.Response) -> Any:
        if not response.content:
            return {}
        try:
            return response.json()
        except ValueError:
            return {"raw": response.text}

    @staticmethod
    def _build_status_error(
        status_code: int,
        body: Any,
        *,
        retry_after: float | None = None,
    ) -> TMSError:
        message = f"TMS request failed with HTTP {status_code}"
        if status_code in (400, 422):
            return TMSValidationError(message, status_code=status_code, response_body=body)
        if status_code in (401, 403):
            return TMSAuthError(message, status_code=status_code, response_body=body)
        if status_code == 404:
            return TMSNotFoundError(message, status_code=status_code, response_body=body)
        if status_code == 409:
            return TMSConflictError(message, status_code=status_code, response_body=body)
        if status_code == 429:
            return TMSRateLimitError(
                message,
                status_code=status_code,
                response_body=body,
                retry_after=retry_after,
            )
        if 500 <= status_code < 600:
            return TMSServerError(message, status_code=status_code, response_body=body)
        return TMSError(message, status_code=status_code, response_body=body)

    def _resolve_api_key(self, api_key: str | None, *, require_auth: bool) -> str | None:
        if not require_auth:
            return None
        resolved = api_key if api_key is not None else self._default_api_key
        if not resolved:
            raise TMSConfigError("TMS API key is required for this endpoint")
        return resolved

    async def _request(
        self,
        method: str,
        path: str,
        *,
        params: dict[str, Any] | None = None,
        json_body: dict[str, Any] | None = None,
        api_key: str | None = None,
        require_auth: bool = True,
        idempotency_key: str | None = None,
        deterministic_idempotency: bool = True,
    ) -> Any:
        upper_method = method.upper()
        resolved_key = self._resolve_api_key(api_key, require_auth=require_auth)

        headers: dict[str, str] = {"Accept": "application/json"}
        if resolved_key:
            headers["Authorization"] = f"Bearer {resolved_key}"

        resolved_idempotency_key: str | None = None
        if upper_method == "POST":
            headers["Content-Type"] = "application/json"
            if idempotency_key:
                resolved_idempotency_key = idempotency_key
            elif deterministic_idempotency:
                resolved_idempotency_key = generate_deterministic_idempotency_key(
                    upper_method,
                    path,
                    json_body,
                )
            else:
                resolved_idempotency_key = generate_unique_idempotency_key()
            headers["Idempotency-Key"] = resolved_idempotency_key

        url = path if self._owns_client else f"{self._base_url}{path}"

        for attempt in range(self._max_retries + 1):
            await self._rate_limiter.acquire(resolved_key)
            try:
                response = await self._http_client.request(
                    upper_method,
                    url,
                    params=params,
                    json=json_body if upper_method == "POST" else None,
                    headers=headers,
                    timeout=self._timeout_seconds,
                )
            except (httpx.TimeoutException, httpx.TransportError) as exc:
                if attempt >= self._max_retries:
                    raise TMSTransportError(
                        f"TMS transport error after {attempt + 1} attempts: {type(exc).__name__}"
                    ) from exc
                delay = compute_backoff_delay(
                    attempt,
                    base_seconds=self._backoff_base_seconds,
                    max_seconds=self._backoff_max_seconds,
                    jitter_fn=self._jitter_fn,
                )
                logger.warning(
                    "tms_retry method=%s path=%s attempt=%s reason=%s delay=%.3f idem=%s",
                    upper_method,
                    path,
                    attempt + 1,
                    type(exc).__name__,
                    delay,
                    resolved_idempotency_key or "",
                )
                await self._sleeper(delay)
                continue

            if 200 <= response.status_code < 300:
                return self._parse_response_body(response)

            body = self._parse_response_body(response)
            retry_after = parse_retry_after(response.headers.get("Retry-After"))
            error = self._build_status_error(
                response.status_code,
                body,
                retry_after=retry_after,
            )

            if not is_retryable_status(response.status_code) or attempt >= self._max_retries:
                raise error

            delay = compute_backoff_delay(
                attempt,
                retry_after=retry_after,
                base_seconds=self._backoff_base_seconds,
                max_seconds=self._backoff_max_seconds,
                jitter_fn=self._jitter_fn,
            )
            logger.warning(
                "tms_retry method=%s path=%s attempt=%s status=%s delay=%.3f idem=%s",
                upper_method,
                path,
                attempt + 1,
                response.status_code,
                delay,
                resolved_idempotency_key or "",
            )
            await self._sleeper(delay)

        raise TMSError("TMS retry loop exited unexpectedly")

    async def create_sandbox_tenant(
        self,
        name: str,
        *,
        idempotency_key: str | None = None,
    ) -> SandboxTenantResponse:
        payload = CreateTenantRequest(name=name).model_dump()
        data = await self._request(
            "POST",
            "/v1/sandbox/tenants",
            json_body=payload,
            require_auth=False,
            idempotency_key=idempotency_key,
            deterministic_idempotency=False,
        )
        return SandboxTenantResponse.model_validate(data)

    async def create_synthetic_ndr(
        self,
        reason_code: str,
        language: str,
        customer_name: str,
        *,
        api_key: str | None = None,
        idempotency_key: str | None = None,
    ) -> TMSActionResponse:
        payload = CreateSyntheticNDRRequest(
            reason_code=reason_code,
            language=language,
            customer_name=customer_name,
        ).model_dump()
        data = await self._request(
            "POST",
            "/v1/sandbox/ndr",
            json_body=payload,
            api_key=api_key,
            idempotency_key=idempotency_key,
            deterministic_idempotency=False,
        )
        return TMSActionResponse.model_validate(data)

    async def list_ndrs(
        self,
        status: NDRStatus | None = "open",
        page: int = 1,
        per_page: int = 50,
        awb: str | None = None,
        *,
        api_key: str | None = None,
    ) -> NDRPageResponse:
        params: dict[str, Any] = {"page": page, "per_page": per_page}
        if status is not None:
            params["status"] = status
        if awb is not None:
            params["awb"] = awb
        data = await self._request("GET", "/v1/ndr", params=params, api_key=api_key)
        if isinstance(data, list):
            return NDRPageResponse(items=[NDREvent.model_validate(item) for item in data])
        return NDRPageResponse.model_validate(data)

    async def fetch_all_ndrs(
        self,
        status: NDRStatus | None = "open",
        per_page: int = 50,
        *,
        api_key: str | None = None,
    ) -> list[NDREvent]:
        deduped: dict[str, NDREvent] = {}
        seen_pages: set[int] = set()
        page: int | None = 1

        while page is not None:
            if page in seen_pages:
                break
            seen_pages.add(page)
            response = await self.list_ndrs(
                status=status,
                page=page,
                per_page=per_page,
                api_key=api_key,
            )
            for event in response.get_events():
                deduped[event.awb] = event
            page = response.next_page

        return list(deduped.values())

    async def get_ndr_by_awb(
        self,
        awb: str,
        *,
        api_key: str | None = None,
    ) -> NDREvent | None:
        response = await self.list_ndrs(status=None, page=1, per_page=50, awb=awb, api_key=api_key)
        events = response.get_events()
        for event in events:
            if event.awb == awb:
                return event
        return events[0] if events else None

    async def get_shipment(
        self,
        awb: str,
        *,
        api_key: str | None = None,
    ) -> ShipmentDetails:
        data = await self._request("GET", f"/v1/shipments/{awb}", api_key=api_key)
        return ShipmentDetails.model_validate(data)

    async def check_pincode(
        self,
        pincode: str,
        *,
        api_key: str | None = None,
    ) -> PincodeServiceability:
        data = await self._request("GET", f"/v1/pincodes/{pincode}", api_key=api_key)
        return PincodeServiceability.model_validate(data)

    async def schedule_reattempt(
        self,
        awb: str,
        date: str,
        slot: ReattemptSlot,
        note: str | None = None,
        *,
        api_key: str | None = None,
        idempotency_key: str | None = None,
        today_ist: date | None = None,
    ) -> TMSActionResponse:
        validated_date = validate_reattempt_date(date, today_ist=today_ist)
        try:
            req = ReattemptRequest(date=validated_date, slot=slot, note=note)
        except ValidationError as exc:
            raise TMSValidationError(str(exc)) from exc
        data = await self._request(
            "POST",
            f"/v1/shipments/{awb}/reattempt",
            json_body=req.to_payload(),
            api_key=api_key,
            idempotency_key=idempotency_key,
        )
        return TMSActionResponse.model_validate(data)

    async def update_address(
        self,
        awb: str,
        line1: str,
        landmark: str,
        city: str,
        pincode: str,
        *,
        check_serviceability: bool = True,
        api_key: str | None = None,
        idempotency_key: str | None = None,
    ) -> TMSActionResponse:
        if check_serviceability:
            serviceability = await self.check_pincode(pincode, api_key=api_key)
            if not serviceability.is_serviceable:
                raise TMSUnserviceablePincodeError(
                    f"Pincode {pincode} is not serviceable",
                    response_body=serviceability.model_dump(),
                )
        payload = AddressUpdateRequest(
            line1=line1,
            landmark=landmark,
            city=city,
            pincode=pincode,
        ).model_dump()
        data = await self._request(
            "POST",
            f"/v1/shipments/{awb}/address",
            json_body=payload,
            api_key=api_key,
            idempotency_key=idempotency_key,
        )
        return TMSActionResponse.model_validate(data)

    async def switch_payment_mode(
        self,
        awb: str,
        mode: PaymentMode = "prepaid",
        *,
        api_key: str | None = None,
        idempotency_key: str | None = None,
    ) -> TMSActionResponse:
        try:
            payload = PaymentModeRequest(mode=mode).model_dump()
        except ValidationError as exc:
            raise TMSValidationError(str(exc)) from exc
        data = await self._request(
            "POST",
            f"/v1/shipments/{awb}/payment-mode",
            json_body=payload,
            api_key=api_key,
            idempotency_key=idempotency_key,
        )
        return TMSActionResponse.model_validate(data)

    async def trigger_rto(
        self,
        awb: str,
        reason: str,
        *,
        api_key: str | None = None,
        idempotency_key: str | None = None,
    ) -> TMSActionResponse:
        payload = RTORequest(reason=reason).model_dump()
        data = await self._request(
            "POST",
            f"/v1/shipments/{awb}/rto",
            json_body=payload,
            api_key=api_key,
            idempotency_key=idempotency_key,
        )
        return TMSActionResponse.model_validate(data)

    async def opt_out(
        self,
        awb: str,
        *,
        api_key: str | None = None,
        idempotency_key: str | None = None,
    ) -> TMSActionResponse:
        data = await self._request(
            "POST",
            f"/v1/shipments/{awb}/opt-out",
            json_body={},
            api_key=api_key,
            idempotency_key=idempotency_key,
        )
        return TMSActionResponse.model_validate(data)

    async def register_webhook(
        self,
        url: str,
        *,
        api_key: str | None = None,
        idempotency_key: str | None = None,
    ) -> TMSActionResponse:
        payload = WebhookRegistrationRequest(url=url).model_dump()
        data = await self._request(
            "POST",
            "/v1/webhooks",
            json_body=payload,
            api_key=api_key,
            idempotency_key=idempotency_key,
        )
        return TMSActionResponse.model_validate(data)
