import redis
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import settings
from app.db.session import check_db_connection

app = FastAPI(title="Dellivery NDR Recovery API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def check_redis_connection() -> bool:
    client: redis.Redis | None = None
    try:
        client = redis.Redis.from_url(
            settings.redis_url,
            socket_connect_timeout=2,
            socket_timeout=2,
        )
        return bool(client.ping())
    except (redis.RedisError, OSError):
        return False
    finally:
        if client is not None:
            client.close()


@app.get("/health")
def health() -> JSONResponse:
    db_ok = check_db_connection()
    redis_ok = check_redis_connection()
    healthy = db_ok and redis_ok

    payload = {
        "status": "ok" if healthy else "degraded",
        "environment": settings.app_env,
        "services": {
            "database": "ok" if db_ok else "error",
            "redis": "ok" if redis_ok else "error",
        },
    }
    return JSONResponse(status_code=200 if healthy else 503, content=payload)
