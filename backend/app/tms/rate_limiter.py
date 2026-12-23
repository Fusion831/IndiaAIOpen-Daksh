import asyncio
import hashlib
import time
from collections import deque
from collections.abc import Awaitable, Callable


class PerKeyRateLimiter:
    def __init__(
        self,
        max_requests: int = 30,
        window_seconds: float = 60.0,
        *,
        clock: Callable[[], float] = time.monotonic,
        sleeper: Callable[[float], Awaitable[None]] = asyncio.sleep,
    ) -> None:
        if max_requests <= 0:
            raise ValueError("max_requests must be positive")
        if window_seconds <= 0:
            raise ValueError("window_seconds must be positive")
        self._max_requests = max_requests
        self._window_seconds = window_seconds
        self._clock = clock
        self._sleeper = sleeper
        self._buckets: dict[str, deque[float]] = {}
        self._locks: dict[str, asyncio.Lock] = {}
        self._registry_lock = asyncio.Lock()

    @staticmethod
    def _bucket_id(api_key: str | None) -> str:
        if not api_key:
            return "__anonymous__"
        return hashlib.sha256(api_key.encode("utf-8")).hexdigest()[:16]

    async def _get_bucket(self, bucket_id: str) -> tuple[asyncio.Lock, deque[float]]:
        async with self._registry_lock:
            if bucket_id not in self._locks:
                self._locks[bucket_id] = asyncio.Lock()
                self._buckets[bucket_id] = deque()
            return self._locks[bucket_id], self._buckets[bucket_id]

    async def acquire(self, api_key: str | None) -> None:
        bucket_id = self._bucket_id(api_key)
        lock, timestamps = await self._get_bucket(bucket_id)
        async with lock:
            while True:
                now = self._clock()
                cutoff = now - self._window_seconds
                while timestamps and timestamps[0] <= cutoff:
                    timestamps.popleft()
                if len(timestamps) < self._max_requests:
                    timestamps.append(now)
                    return
                wait_seconds = timestamps[0] + self._window_seconds - now
                if wait_seconds > 0:
                    await self._sleeper(wait_seconds)
