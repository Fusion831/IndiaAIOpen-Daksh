import json
from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

ROOT_DIR = Path(__file__).resolve().parents[2]


def _normalize_postgres_url(url: str) -> str:
    clean = url.strip()
    if clean.startswith("postgres://"):
        return "postgresql+psycopg://" + clean.removeprefix("postgres://")
    if clean.startswith("postgresql://"):
        return "postgresql+psycopg://" + clean.removeprefix("postgresql://")
    return clean


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(ROOT_DIR / ".env", ROOT_DIR / ".env.local", ".env", ".env.local"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_env: str = "development"
    log_level: str = "INFO"
    enable_eval_hooks: bool = False
    app_secret_key: str = ""
    eval_key_ttl_seconds: int = 86400
    api_base_url: str = ""
    frontend_url: str = ""
    cors_origins: str = ""

    tms_base_url: str
    tms_api_key: str = ""
    tms_timeout_seconds: float = 15.0
    tms_max_retries: int = 5
    tms_rate_limit_per_minute: int = 30
    tms_rate_limit_window_seconds: float = 60.0
    tms_backoff_base_seconds: float = 0.5
    tms_backoff_max_seconds: float = 60.0

    database_url: str
    database_url_unpooled: str = ""
    direct_database_url: str = ""

    gemini_api_key: str = ""
    gemini_model: str
    gemini_max_rpm: int = 0
    gemini_max_retries: int = 5
    gemini_daily_limit: int = 500
    gemini_rpm_limit: int = 15
    gemini_quota_timezone: str = "America/Los_Angeles"
    usd_to_inr: float = 86.0
    log_masked_text: bool = True

    @property
    def sqlalchemy_database_url(self) -> str:
        return _normalize_postgres_url(self.database_url)

    @property
    def alembic_database_url(self) -> str:
        return _normalize_postgres_url(
            self.direct_database_url or self.database_url_unpooled or self.database_url
        )

    @property
    def cors_origin_list(self) -> list[str]:
        fallback = [self.frontend_url] if self.frontend_url.strip() else []
        raw = self.cors_origins.strip()
        if not raw:
            return fallback
        if raw.startswith("["):
            parsed = json.loads(raw)
            if isinstance(parsed, list):
                origins = [str(item).strip() for item in parsed if str(item).strip()]
                return origins or fallback
        origins = [item.strip() for item in raw.split(",") if item.strip()]
        return origins or fallback


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
