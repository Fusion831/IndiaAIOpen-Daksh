from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.agent.llm import GeminiLLMClient
from app.agent.orchestrator import AgentOrchestrator
from app.agent.quota import LLMQuotaTracker
from app.agent.safety import install_pii_log_filter
from app.config import Settings, settings
from app.db.session import SessionLocal, check_db_connection
from app.routers import auth, customer, eval_hooks, ops, shipments
from app.services.writeback import WriteBackService
from app.tms.client import TMSClient


def create_app(app_settings: Settings | None = None) -> FastAPI:
    active_settings = settings if app_settings is None else app_settings
    install_pii_log_filter(active_settings.log_masked_text)

    @asynccontextmanager
    async def lifespan(fastapi_app: FastAPI) -> AsyncIterator[None]:
        client = TMSClient(
            base_url=active_settings.tms_base_url,
            default_api_key=active_settings.tms_api_key,
            timeout_seconds=active_settings.tms_timeout_seconds,
            max_retries=active_settings.tms_max_retries,
            backoff_base_seconds=active_settings.tms_backoff_base_seconds,
            backoff_max_seconds=active_settings.tms_backoff_max_seconds,
        )
        writeback_service = WriteBackService(client, SessionLocal)
        quota_tracker = LLMQuotaTracker(
            session_factory=SessionLocal,
            default_model=active_settings.gemini_model,
            daily_limit=active_settings.gemini_daily_limit,
            rpm_limit=active_settings.gemini_rpm_limit,
            quota_timezone=active_settings.gemini_quota_timezone,
        )
        llm_client = GeminiLLMClient(
            api_key=active_settings.gemini_api_key,
            model=active_settings.gemini_model,
            max_retries=active_settings.gemini_max_retries,
            max_rpm=active_settings.gemini_max_rpm or None,
            quota_tracker=quota_tracker,
        )
        orchestrator = AgentOrchestrator(
            client,
            writeback_service,
            llm_client,
            SessionLocal,
            usd_to_inr=active_settings.usd_to_inr,
        )
        fastapi_app.state.tms_client = client
        fastapi_app.state.writeback_service = writeback_service
        fastapi_app.state.llm_quota_tracker = quota_tracker
        fastapi_app.state.agent_orchestrator = orchestrator
        try:
            yield
        finally:
            await client.aclose()

    fastapi_app = FastAPI(
        title="Dellivery NDR Recovery API",
        version="0.1.0",
        lifespan=lifespan,
    )

    fastapi_app.add_middleware(
        CORSMiddleware,
        allow_origins=active_settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @fastapi_app.get("/health")
    def health() -> JSONResponse:
        db_ok = check_db_connection()

        payload = {
            "status": "ok" if db_ok else "degraded",
            "environment": active_settings.app_env,
            "services": {
                "database": "ok" if db_ok else "error",
            },
        }
        return JSONResponse(status_code=200 if db_ok else 503, content=payload)

    fastapi_app.include_router(auth.router)
    fastapi_app.include_router(shipments.router)
    fastapi_app.include_router(customer.router)
    fastapi_app.include_router(ops.ops_router)
    fastapi_app.include_router(ops.webhook_router)
    if active_settings.enable_eval_hooks:
        fastapi_app.include_router(eval_hooks.router)

    return fastapi_app


app = create_app()
