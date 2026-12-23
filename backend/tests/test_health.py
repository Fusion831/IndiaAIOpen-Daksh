import pytest
from fastapi.testclient import TestClient

from app import main as app_main

client = TestClient(app_main.app)


def test_health_ok() -> None:
    response = client.get("/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["services"] == {"database": "ok", "redis": "ok"}


def test_health_degraded_when_dependency_unavailable(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(app_main, "check_redis_connection", lambda: False)
    response = client.get("/health")
    assert response.status_code == 503
    body = response.json()
    assert body["status"] == "degraded"
    assert body["services"]["redis"] == "error"
