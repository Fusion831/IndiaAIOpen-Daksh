from datetime import date

import httpx
import pytest
import respx

from app.tms.client import TMSClient
from app.tms.exceptions import (
    TMSAuthError,
    TMSConfigError,
    TMSConflictError,
    TMSNotFoundError,
    TMSServerError,
    TMSTransportError,
    TMSUnserviceablePincodeError,
    TMSValidationError,
)
from app.tms.rate_limiter import PerKeyRateLimiter
from app.tms.retry import compute_backoff_delay, parse_retry_after

BASE_URL = "https://tms.example.test"


async def _noop_sleep(_: float) -> None:
    return None


@respx.mock
async def test_auth_tenant_isolation_and_sandbox_tenant() -> None:
    tenant_route = respx.post(f"{BASE_URL}/v1/sandbox/tenants").mock(
        return_value=httpx.Response(201, json={"api_key": "tenant-key-new", "name": "demo"})
    )
    ndr_route = respx.get(f"{BASE_URL}/v1/ndr").mock(
        return_value=httpx.Response(200, json={"items": [], "next_page": None})
    )

    async with TMSClient(
        base_url=BASE_URL,
        default_api_key="default-key",
        sleeper=_noop_sleep,
        jitter_fn=None,
    ) as client:
        tenant = await client.create_sandbox_tenant("demo")
        assert tenant.resolved_api_key == "tenant-key-new"
        assert "Authorization" not in tenant_route.calls[0].request.headers
        assert tenant_route.calls[0].request.headers["Idempotency-Key"]

        await client.list_ndrs()
        assert ndr_route.calls[0].request.headers["Authorization"] == "Bearer default-key"

        await client.list_ndrs(api_key="override-key")
        assert ndr_route.calls[1].request.headers["Authorization"] == "Bearer override-key"


async def test_missing_api_key_raises_config_error() -> None:
    async with TMSClient(
        base_url=BASE_URL,
        default_api_key="",
        sleeper=_noop_sleep,
        jitter_fn=None,
    ) as client:
        with pytest.raises(TMSConfigError):
            await client.get_shipment("AWB123")


@respx.mock
async def test_all_post_requests_send_idempotency_key_without_pii() -> None:
    routes = [
        respx.post(f"{BASE_URL}/v1/sandbox/tenants").mock(
            return_value=httpx.Response(201, json={"api_key": "k"})
        ),
        respx.post(f"{BASE_URL}/v1/sandbox/ndr").mock(
            return_value=httpx.Response(201, json={"awb": "AWB1"})
        ),
        respx.post(f"{BASE_URL}/v1/shipments/AWB1/reattempt").mock(
            return_value=httpx.Response(200, json={"ok": True})
        ),
        respx.post(f"{BASE_URL}/v1/shipments/AWB1/address").mock(
            return_value=httpx.Response(200, json={"ok": True})
        ),
        respx.post(f"{BASE_URL}/v1/shipments/AWB1/payment-mode").mock(
            return_value=httpx.Response(200, json={"ok": True})
        ),
        respx.post(f"{BASE_URL}/v1/shipments/AWB1/rto").mock(
            return_value=httpx.Response(200, json={"ok": True})
        ),
        respx.post(f"{BASE_URL}/v1/shipments/AWB1/opt-out").mock(
            return_value=httpx.Response(200, json={"ok": True})
        ),
        respx.post(f"{BASE_URL}/v1/webhooks").mock(
            return_value=httpx.Response(201, json={"ok": True})
        ),
    ]
    respx.get(f"{BASE_URL}/v1/pincodes/110075").mock(
        return_value=httpx.Response(200, json={"pincode": "110075", "serviceable": True})
    )

    today = date(2026, 12, 23)
    async with TMSClient(
        base_url=BASE_URL,
        default_api_key="key-1",
        sleeper=_noop_sleep,
        jitter_fn=None,
    ) as client:
        await client.create_sandbox_tenant("tenant-a")
        await client.create_synthetic_ndr("CUSTOMER_NOT_REACHABLE", "hi", "Private Name")
        await client.schedule_reattempt("AWB1", "2026-12-24", "afternoon", "call", today_ist=today)
        await client.update_address(
            "AWB1",
            "Flat 402 Lotus Residency",
            "Near Metro Gate 2",
            "New Delhi",
            "110075",
        )
        await client.switch_payment_mode("AWB1", "prepaid")
        await client.trigger_rto("AWB1", "customer_refused")
        await client.opt_out("AWB1")
        await client.register_webhook("https://callback.example.test/tms")

    for route in routes:
        assert route.called
        idem_key = route.calls[0].request.headers.get("Idempotency-Key")
        assert idem_key
        assert "Private" not in idem_key
        assert "Lotus" not in idem_key
        assert "110075" not in idem_key


@respx.mock
async def test_retry_5xx_and_dropped_response_reuse_identical_idempotency_key() -> None:
    route = respx.post(f"{BASE_URL}/v1/shipments/AWB9/reattempt").mock(
        side_effect=[
            httpx.Response(500, json={"error": "boom"}),
            httpx.Response(503, json={"error": "unavailable"}),
            httpx.ReadTimeout("dropped response"),
            httpx.RemoteProtocolError("connection reset"),
            httpx.Response(200, json={"status": "scheduled"}),
            httpx.Response(200, json={"status": "scheduled"}),
        ]
    )
    delays: list[float] = []

    async def record_sleep(seconds: float) -> None:
        delays.append(seconds)

    today = date(2026, 12, 23)
    async with TMSClient(
        base_url=BASE_URL,
        default_api_key="key-1",
        max_retries=5,
        backoff_base_seconds=0.5,
        backoff_max_seconds=60.0,
        sleeper=record_sleep,
        jitter_fn=None,
    ) as client:
        first = await client.schedule_reattempt("AWB9", "2026-12-24", "morning", today_ist=today)
        second = await client.schedule_reattempt("AWB9", "2026-12-24", "morning", today_ist=today)

    assert first.model_dump() == {"status": "scheduled"}
    assert second.model_dump() == {"status": "scheduled"}
    assert len(route.calls) == 6
    keys = [call.request.headers["Idempotency-Key"] for call in route.calls]
    assert len(set(keys)) == 1
    assert delays == [0.5, 1.0, 2.0, 4.0]


@respx.mock
async def test_retry_exhaustion_raises_server_and_transport_errors() -> None:
    respx.get(f"{BASE_URL}/v1/shipments/S500").mock(return_value=httpx.Response(502))
    respx.get(f"{BASE_URL}/v1/shipments/STIMEOUT").mock(side_effect=httpx.ReadTimeout("timeout"))

    async with TMSClient(
        base_url=BASE_URL,
        default_api_key="key-1",
        max_retries=2,
        sleeper=_noop_sleep,
        jitter_fn=None,
    ) as client:
        with pytest.raises(TMSServerError):
            await client.get_shipment("S500")
        with pytest.raises(TMSTransportError):
            await client.get_shipment("STIMEOUT")


@respx.mock
async def test_non_retryable_4xx_fail_fast_and_409_retries() -> None:
    cases = [
        (400, TMSValidationError),
        (401, TMSAuthError),
        (403, TMSAuthError),
        (404, TMSNotFoundError),
        (422, TMSValidationError),
    ]
    async with TMSClient(
        base_url=BASE_URL,
        default_api_key="key-1",
        max_retries=3,
        sleeper=_noop_sleep,
        jitter_fn=None,
    ) as client:
        for status_code, exc_cls in cases:
            route = respx.get(f"{BASE_URL}/v1/shipments/ERR{status_code}").mock(
                return_value=httpx.Response(status_code)
            )
            with pytest.raises(exc_cls):
                await client.get_shipment(f"ERR{status_code}")
            assert len(route.calls) == 1

        conflict_route = respx.post(f"{BASE_URL}/v1/shipments/C1/opt-out").mock(
            side_effect=[
                httpx.Response(409),
                httpx.Response(200, json={"opted_out": True}),
            ]
        )
        result = await client.opt_out("C1")
        assert result.model_dump() == {"opted_out": True}
        assert len(conflict_route.calls) == 2
        assert (
            conflict_route.calls[0].request.headers["Idempotency-Key"]
            == conflict_route.calls[1].request.headers["Idempotency-Key"]
        )

        always_conflict = respx.post(f"{BASE_URL}/v1/shipments/C2/opt-out").mock(
            return_value=httpx.Response(409)
        )
        with pytest.raises(TMSConflictError):
            await client.opt_out("C2")
        assert len(always_conflict.calls) == 4


def test_backoff_uses_min_of_retry_after_and_capped_exponential() -> None:
    assert compute_backoff_delay(0, base_seconds=0.5, max_seconds=60.0) == 0.5
    assert compute_backoff_delay(1, base_seconds=0.5, max_seconds=60.0) == 1.0
    assert compute_backoff_delay(2, base_seconds=0.5, max_seconds=60.0) == 2.0
    assert compute_backoff_delay(10, base_seconds=0.5, max_seconds=60.0) == 60.0

    assert compute_backoff_delay(3, retry_after=1.5, base_seconds=0.5, max_seconds=60.0) == 1.5
    assert compute_backoff_delay(1, retry_after=10.0, base_seconds=0.5, max_seconds=60.0) == 1.0
    assert compute_backoff_delay(10, retry_after=120.0, base_seconds=0.5, max_seconds=60.0) == 60.0
    assert parse_retry_after("12.5") == 12.5
    assert parse_retry_after("invalid") is None
    assert parse_retry_after(None) is None


@respx.mock
async def test_429_respects_min_retry_after_and_exp_backoff() -> None:
    route = respx.get(f"{BASE_URL}/v1/shipments/R429").mock(
        side_effect=[
            httpx.Response(429, headers={"Retry-After": "0.2"}),
            httpx.Response(429, headers={"Retry-After": "25"}),
            httpx.Response(200, json={"awb": "R429"}),
        ]
    )
    delays: list[float] = []

    async def record_sleep(seconds: float) -> None:
        delays.append(seconds)

    async with TMSClient(
        base_url=BASE_URL,
        default_api_key="key-1",
        max_retries=4,
        backoff_base_seconds=0.5,
        backoff_max_seconds=60.0,
        sleeper=record_sleep,
        jitter_fn=None,
    ) as client:
        shipment = await client.get_shipment("R429")

    assert shipment.awb == "R429"
    assert len(route.calls) == 3
    assert delays == [0.2, 1.0]


async def test_rate_limiter_30_per_minute_per_key_isolated() -> None:
    now = 0.0
    sleeps: list[float] = []

    def fake_clock() -> float:
        return now

    async def fake_sleep(seconds: float) -> None:
        nonlocal now
        sleeps.append(seconds)
        now += seconds

    limiter = PerKeyRateLimiter(
        max_requests=30,
        window_seconds=60.0,
        clock=fake_clock,
        sleeper=fake_sleep,
    )

    for _ in range(30):
        await limiter.acquire("tenant-a")
    assert sleeps == []

    await limiter.acquire("tenant-b")
    assert sleeps == []

    await limiter.acquire("tenant-a")
    assert sleeps == [60.0]


@respx.mock
async def test_pagination_fetches_all_pages_and_deduplicates_by_awb() -> None:
    respx.get(f"{BASE_URL}/v1/ndr").mock(
        side_effect=[
            httpx.Response(
                200,
                json={
                    "items": [{"awb": "AWB1", "attempt_no": 1}, {"awb": "AWB2"}],
                    "next_page": 2,
                },
            ),
            httpx.Response(
                200,
                json={
                    "items": [{"awb": "AWB2", "attempt_no": 2}, {"awb": "AWB3"}],
                    "next_page": 3,
                },
            ),
            httpx.Response(
                200,
                json={
                    "items": [{"awb": "AWB4"}],
                    "next_page": None,
                },
            ),
        ]
    )

    async with TMSClient(
        base_url=BASE_URL,
        default_api_key="key-1",
        sleeper=_noop_sleep,
        jitter_fn=None,
    ) as client:
        events = await client.fetch_all_ndrs()

    assert [e.awb for e in events] == ["AWB1", "AWB2", "AWB3", "AWB4"]
    assert events[1].attempt_no == 2


@respx.mock
async def test_reattempt_date_and_slot_validation() -> None:
    route = respx.post(f"{BASE_URL}/v1/shipments/AWB1/reattempt").mock(
        return_value=httpx.Response(200, json={"ok": True})
    )
    today = date(2026, 12, 24)

    async with TMSClient(
        base_url=BASE_URL,
        default_api_key="key-1",
        sleeper=_noop_sleep,
        jitter_fn=None,
    ) as client:
        with pytest.raises(TMSValidationError):
            await client.schedule_reattempt("AWB1", "2026-12-23", "morning", today_ist=today)
        with pytest.raises(TMSValidationError):
            await client.schedule_reattempt("AWB1", "2026-12-28", "morning", today_ist=today)
        with pytest.raises(TMSValidationError):
            await client.schedule_reattempt("AWB1", "2026-12-27", "morning", today_ist=today)
        with pytest.raises(TMSValidationError):
            await client.schedule_reattempt("AWB1", "24-12-2026", "morning", today_ist=today)
        with pytest.raises(TMSValidationError):
            await client.schedule_reattempt("AWB1", "2026-12-25", "night", today_ist=today)  # type: ignore[arg-type]

        assert not route.called
        await client.schedule_reattempt("AWB1", "2026-12-26", "evening", today_ist=today)
        assert len(route.calls) == 1


@respx.mock
async def test_update_address_checks_pincode_serviceability_first() -> None:
    unserviceable_pin = respx.get(f"{BASE_URL}/v1/pincodes/999999").mock(
        return_value=httpx.Response(200, json={"pincode": "999999", "serviceable": False})
    )
    serviceable_pin = respx.get(f"{BASE_URL}/v1/pincodes/110075").mock(
        return_value=httpx.Response(200, json={"pincode": "110075", "serviceable": True})
    )
    addr_route = respx.post(f"{BASE_URL}/v1/shipments/AWB1/address").mock(
        return_value=httpx.Response(200, json={"updated": True})
    )

    async with TMSClient(
        base_url=BASE_URL,
        default_api_key="key-1",
        sleeper=_noop_sleep,
        jitter_fn=None,
    ) as client:
        with pytest.raises(TMSUnserviceablePincodeError):
            await client.update_address("AWB1", "Line 1", "Landmark", "City", "999999")
        assert unserviceable_pin.called
        assert not addr_route.called

        resp = await client.update_address("AWB1", "Line 1", "Landmark", "New Delhi", "110075")
        assert resp.model_dump() == {"updated": True}
        assert serviceable_pin.called
        assert len(addr_route.calls) == 1
