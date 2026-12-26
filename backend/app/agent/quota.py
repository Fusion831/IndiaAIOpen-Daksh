import threading
import time
from collections import deque
from datetime import UTC, datetime, timedelta
from typing import Literal
from zoneinfo import ZoneInfo

from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, sessionmaker

from app.db.models import LLMQuotaDaily
from app.db.session import SessionLocal


class LLMQuotaStatus(BaseModel):
    model: str
    daily_used: int
    daily_limit: int
    daily_remaining: int | None
    daily_pct_used: float
    minute_used: int
    minute_limit: int
    minute_remaining: int | None
    daily_exhausted: bool
    quota_date: str
    quota_timezone: str
    resets_at: str
    storage: Literal["postgres", "memory"]
    updated_at: datetime


class LLMQuotaTracker:
    def __init__(
        self,
        *,
        session_factory: sessionmaker[Session] | None = SessionLocal,
        default_model: str,
        daily_limit: int = 500,
        rpm_limit: int = 15,
        quota_timezone: str = "America/Los_Angeles",
    ) -> None:
        self._session_factory = session_factory
        self._default_model = default_model
        self._daily_limit = max(0, daily_limit)
        self._rpm_limit = max(0, rpm_limit)
        self._quota_timezone = quota_timezone
        self._tz = ZoneInfo(quota_timezone)
        self._lock = threading.Lock()
        self._minute_hits: dict[str, deque[float]] = {}
        self._mem_daily: dict[tuple[str, str], int] = {}
        self._mem_exhausted: dict[tuple[str, str], str] = {}

    def _window(self) -> tuple[str, str]:
        now_tz = datetime.now(self._tz)
        quota_date = now_tz.date().isoformat()
        next_midnight = datetime(
            now_tz.year,
            now_tz.month,
            now_tz.day,
            tzinfo=self._tz,
        ) + timedelta(days=1)
        return quota_date, next_midnight.isoformat()

    def _record_minute_hit(self, model_name: str) -> int:
        now = time.monotonic()
        cutoff = now - 60.0
        with self._lock:
            hits = self._minute_hits.setdefault(model_name, deque())
            while hits and hits[0] <= cutoff:
                hits.popleft()
            hits.append(now)
            return len(hits)

    def _count_minute_hits(self, model_name: str) -> int:
        cutoff = time.monotonic() - 60.0
        with self._lock:
            hits = self._minute_hits.get(model_name)
            if hits is None:
                return 0
            while hits and hits[0] <= cutoff:
                hits.popleft()
            return len(hits)

    def _compose_status(
        self,
        *,
        model_name: str,
        quota_date: str,
        default_resets_at: str,
        daily_used: int,
        minute_used: int,
        exhausted_resets_at: str | None,
        storage: Literal["postgres", "memory"],
    ) -> LLMQuotaStatus:
        daily_exhausted = bool(exhausted_resets_at) or (
            self._daily_limit > 0 and daily_used >= self._daily_limit
        )
        if self._daily_limit > 0:
            daily_remaining: int | None = (
                0 if exhausted_resets_at else max(0, self._daily_limit - daily_used)
            )
            daily_pct_used = round(min(100.0, (daily_used / self._daily_limit) * 100.0), 1)
        else:
            daily_remaining = None
            daily_pct_used = 0.0
        minute_remaining: int | None = (
            max(0, self._rpm_limit - minute_used) if self._rpm_limit > 0 else None
        )
        return LLMQuotaStatus(
            model=model_name,
            daily_used=daily_used,
            daily_limit=self._daily_limit,
            daily_remaining=daily_remaining,
            daily_pct_used=daily_pct_used,
            minute_used=minute_used,
            minute_limit=self._rpm_limit,
            minute_remaining=minute_remaining,
            daily_exhausted=daily_exhausted,
            quota_date=quota_date,
            quota_timezone=self._quota_timezone,
            resets_at=exhausted_resets_at or default_resets_at,
            storage=storage,
            updated_at=datetime.now(UTC),
        )

    def record_request(self, model: str | None = None) -> LLMQuotaStatus:
        model_name = model or self._default_model
        quota_date, default_resets_at = self._window()
        minute_used = self._record_minute_hit(model_name)
        if self._session_factory is not None:
            try:
                with self._session_factory() as db:
                    stmt = (
                        pg_insert(LLMQuotaDaily)
                        .values(
                            model=model_name,
                            quota_date=quota_date,
                            daily_used=1,
                        )
                        .on_conflict_do_update(
                            constraint="uq_llm_quota_daily_model_date",
                            set_={
                                "daily_used": LLMQuotaDaily.daily_used + 1,
                                "updated_at": func.now(),
                            },
                        )
                        .returning(LLMQuotaDaily.daily_used, LLMQuotaDaily.exhausted_resets_at)
                    )
                    daily_val, exhausted_val = db.execute(stmt).one()
                    db.commit()
                return self._compose_status(
                    model_name=model_name,
                    quota_date=quota_date,
                    default_resets_at=default_resets_at,
                    daily_used=int(daily_val),
                    minute_used=minute_used,
                    exhausted_resets_at=str(exhausted_val) if exhausted_val else None,
                    storage="postgres",
                )
            except SQLAlchemyError:
                pass
        d_key = (model_name, quota_date)
        with self._lock:
            daily_used = self._mem_daily.get(d_key, 0) + 1
            self._mem_daily[d_key] = daily_used
            exhausted_val = self._mem_exhausted.get(d_key)
        return self._compose_status(
            model_name=model_name,
            quota_date=quota_date,
            default_resets_at=default_resets_at,
            daily_used=daily_used,
            minute_used=minute_used,
            exhausted_resets_at=exhausted_val,
            storage="memory",
        )

    def mark_daily_exhausted(
        self,
        model: str | None = None,
        retry_after_seconds: float | None = None,
    ) -> None:
        model_name = model or self._default_model
        quota_date, default_resets_at = self._window()
        if retry_after_seconds is not None and retry_after_seconds > 0:
            resets_at = (
                datetime.now(self._tz) + timedelta(seconds=retry_after_seconds)
            ).isoformat()
        else:
            resets_at = default_resets_at
        if self._session_factory is not None:
            try:
                target_used = max(0, self._daily_limit)
                with self._session_factory() as db:
                    stmt = (
                        pg_insert(LLMQuotaDaily)
                        .values(
                            model=model_name,
                            quota_date=quota_date,
                            daily_used=target_used,
                            exhausted_resets_at=resets_at,
                        )
                        .on_conflict_do_update(
                            constraint="uq_llm_quota_daily_model_date",
                            set_={
                                "daily_used": func.greatest(
                                    LLMQuotaDaily.daily_used, target_used
                                ),
                                "exhausted_resets_at": resets_at,
                                "updated_at": func.now(),
                            },
                        )
                    )
                    db.execute(stmt)
                    db.commit()
                return
            except SQLAlchemyError:
                pass
        d_key = (model_name, quota_date)
        with self._lock:
            self._mem_exhausted[d_key] = resets_at
            if self._daily_limit > 0 and self._mem_daily.get(d_key, 0) < self._daily_limit:
                self._mem_daily[d_key] = self._daily_limit

    def set_daily_used(self, count: int, model: str | None = None) -> LLMQuotaStatus:
        model_name = model or self._default_model
        sanitized = max(0, int(count))
        quota_date, default_resets_at = self._window()
        minute_used = self._count_minute_hits(model_name)
        clear_exhausted = self._daily_limit <= 0 or sanitized < self._daily_limit
        if self._session_factory is not None:
            try:
                with self._session_factory() as db:
                    update_fields: dict[str, object] = {
                        "daily_used": sanitized,
                        "updated_at": func.now(),
                    }
                    if clear_exhausted:
                        update_fields["exhausted_resets_at"] = None
                    stmt = (
                        pg_insert(LLMQuotaDaily)
                        .values(
                            model=model_name,
                            quota_date=quota_date,
                            daily_used=sanitized,
                            exhausted_resets_at=None,
                        )
                        .on_conflict_do_update(
                            constraint="uq_llm_quota_daily_model_date",
                            set_=update_fields,
                        )
                        .returning(LLMQuotaDaily.daily_used, LLMQuotaDaily.exhausted_resets_at)
                    )
                    daily_val, exhausted_val = db.execute(stmt).one()
                    db.commit()
                return self._compose_status(
                    model_name=model_name,
                    quota_date=quota_date,
                    default_resets_at=default_resets_at,
                    daily_used=int(daily_val),
                    minute_used=minute_used,
                    exhausted_resets_at=str(exhausted_val) if exhausted_val else None,
                    storage="postgres",
                )
            except SQLAlchemyError:
                pass
        d_key = (model_name, quota_date)
        with self._lock:
            self._mem_daily[d_key] = sanitized
            if clear_exhausted:
                self._mem_exhausted.pop(d_key, None)
            exhausted_val = self._mem_exhausted.get(d_key)
        return self._compose_status(
            model_name=model_name,
            quota_date=quota_date,
            default_resets_at=default_resets_at,
            daily_used=sanitized,
            minute_used=minute_used,
            exhausted_resets_at=exhausted_val,
            storage="memory",
        )

    def get_status(self, model: str | None = None) -> LLMQuotaStatus:
        model_name = model or self._default_model
        quota_date, default_resets_at = self._window()
        minute_used = self._count_minute_hits(model_name)
        if self._session_factory is not None:
            try:
                with self._session_factory() as db:
                    row = db.scalar(
                        select(LLMQuotaDaily).where(
                            LLMQuotaDaily.model == model_name,
                            LLMQuotaDaily.quota_date == quota_date,
                        )
                    )
                    daily_used = int(row.daily_used) if row is not None else 0
                    exhausted_val = row.exhausted_resets_at if row is not None else None
                return self._compose_status(
                    model_name=model_name,
                    quota_date=quota_date,
                    default_resets_at=default_resets_at,
                    daily_used=daily_used,
                    minute_used=minute_used,
                    exhausted_resets_at=exhausted_val,
                    storage="postgres",
                )
            except SQLAlchemyError:
                pass
        d_key = (model_name, quota_date)
        with self._lock:
            daily_used = self._mem_daily.get(d_key, 0)
            exhausted_val = self._mem_exhausted.get(d_key)
        return self._compose_status(
            model_name=model_name,
            quota_date=quota_date,
            default_resets_at=default_resets_at,
            daily_used=daily_used,
            minute_used=minute_used,
            exhausted_resets_at=exhausted_val,
            storage="memory",
        )
