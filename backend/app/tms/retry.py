import random
import time
from collections.abc import Callable
from email.utils import parsedate_to_datetime

RETRYABLE_STATUS_CODES = frozenset({409, 429, 500, 502, 503, 504})


def is_retryable_status(status_code: int) -> bool:
    return status_code in RETRYABLE_STATUS_CODES or 500 <= status_code < 600


def parse_retry_after(header_value: str | None, *, now: float | None = None) -> float | None:
    if not header_value:
        return None
    stripped = header_value.strip()
    if not stripped:
        return None
    try:
        seconds = float(stripped)
    except ValueError:
        try:
            target_dt = parsedate_to_datetime(stripped)
        except (TypeError, ValueError):
            return None
        current_ts = time.time() if now is None else now
        return max(0.0, target_dt.timestamp() - current_ts)
    if seconds < 0:
        return 0.0
    return seconds


def default_jitter(delay: float) -> float:
    return delay + random.uniform(0.0, min(0.25, delay * 0.2))


def compute_backoff_delay(
    attempt: int,
    *,
    retry_after: float | None = None,
    base_seconds: float = 0.5,
    max_seconds: float = 60.0,
    jitter_fn: Callable[[float], float] | None = None,
) -> float:
    exp_backoff = min(base_seconds * (2**attempt), max_seconds)
    if jitter_fn is not None:
        exp_backoff = min(max(0.0, jitter_fn(exp_backoff)), max_seconds)
    if retry_after is not None:
        return min(max(0.0, retry_after), exp_backoff)
    return exp_backoff
