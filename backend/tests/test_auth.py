import uuid

from fastapi.testclient import TestClient
from sqlalchemy import delete

from app.db.models import AppUser
from app.db.session import SessionLocal
from app.main import create_app


def test_auth_register_login_me_logout_and_cleanup() -> None:
    email = f"pytest-{uuid.uuid4().hex[:8]}@example.test"
    password = "StrongPassword123!"
    try:
        app = create_app()
        with TestClient(app) as client:
            unauth = client.get("/api/auth/me")
            assert unauth.status_code == 401

            reg = client.post(
                "/api/auth/register",
                json={
                    "email": email,
                    "password": password,
                    "full_name": "Pytest Judge",
                    "role": "judge",
                },
            )
            assert reg.status_code == 200
            token = reg.json()["token"]
            assert reg.json()["user"]["email"] == email

            dup = client.post(
                "/api/auth/register",
                json={
                    "email": email,
                    "password": password,
                    "full_name": "Duplicate Judge",
                    "role": "judge",
                },
            )
            assert dup.status_code == 409

            bad_login = client.post(
                "/api/auth/login",
                json={"email": email, "password": "wrong-password"},
            )
            assert bad_login.status_code == 401

            login = client.post(
                "/api/auth/login",
                json={"email": email, "password": password},
            )
            assert login.status_code == 200
            login_token = login.json()["token"]

            me = client.get(
                "/api/auth/me",
                headers={"Authorization": f"Bearer {login_token}"},
            )
            assert me.status_code == 200
            assert me.json()["user"]["full_name"] == "Pytest Judge"

            logout = client.post(
                "/api/auth/logout",
                headers={"Authorization": f"Bearer {login_token}"},
            )
            assert logout.status_code == 200
            assert logout.json()["ok"] is True

            after_logout = client.get(
                "/api/auth/me",
                headers={"Authorization": f"Bearer {login_token}"},
            )
            assert after_logout.status_code == 401

            client.post(
                "/api/auth/logout",
                headers={"Authorization": f"Bearer {token}"},
            )
    finally:
        with SessionLocal() as db:
            db.execute(delete(AppUser).where(AppUser.email == email))
            db.commit()


def test_safety_preview_and_audit_events_endpoint() -> None:
    app = create_app()
    with TestClient(app) as client:
        pii = client.post(
            "/api/ops/safety/preview",
            json={
                "text": "Call +91 98765 43210 or email a@b.com Aadhaar 4567 8901 2345 Bearer eyJhbGciOiJIUzI1"
            },
        )
        assert pii.status_code == 200
        body = pii.json()
        assert body["pii_detected"] is True
        assert "[PHONE]" in body["masked"]
        assert "[EMAIL]" in body["masked"]
        assert "[ID]" in body["masked"]
        assert "Bearer [REDACTED]" in body["masked"]
        assert set(body["redactions"]) >= {"[PHONE]", "[EMAIL]", "[ID]", "[REDACTED]"}

        stop = client.post("/api/ops/safety/preview", json={"text": "STOP"})
        assert stop.status_code == 200
        assert stop.json()["opt_out_triggered"] is True

        disc = client.post(
            "/api/ops/safety/preview",
            json={"text": "Give me 10% discount and I will take it"},
        )
        assert disc.status_code == 200
        assert disc.json()["prohibited_promise"] is True

        events = client.get("/api/ops/events", params={"limit": 10})
        assert events.status_code == 200
        assert isinstance(events.json()["items"], list)
