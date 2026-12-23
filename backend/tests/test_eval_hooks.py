import httpx
import respx
from fastapi.testclient import TestClient

from app.config import settings
from app.main import create_app


def test_eval_hooks_disabled_by_default() -> None:
    disabled_settings = settings.model_copy(update={"enable_eval_hooks": False})
    with TestClient(create_app(disabled_settings)) as client:
        assert (
            client.post(
                "/api/eval/conversations",
                json={"awb": "AWB1", "tms_api_key": "k"},
            ).status_code
            == 404
        )
        assert (
            client.post(
                "/api/eval/conversations/conv-1/messages",
                json={"text": "hello"},
            ).status_code
            == 404
        )


@respx.mock
def test_eval_hooks_enabled_fetches_ndr_and_reports_pending_components() -> None:
    base_url = settings.tms_base_url.rstrip("/")
    ndr_route = respx.get(f"{base_url}/v1/ndr").mock(
        side_effect=[
            httpx.Response(200, json={"items": [{"awb": "AWB-EVAL-1"}], "next_page": None}),
            httpx.Response(200, json={"items": [], "next_page": None}),
            httpx.Response(401, json={"detail": "unauthorized"}),
        ]
    )

    enabled_settings = settings.model_copy(update={"enable_eval_hooks": True})
    with TestClient(create_app(enabled_settings)) as client:
        resp_ok_fetch = client.post(
            "/api/eval/conversations",
            json={"awb": "AWB-EVAL-1", "tms_api_key": "eval-tenant-key"},
        )
        assert resp_ok_fetch.status_code == 501
        assert ndr_route.calls[0].request.headers["Authorization"] == "Bearer eval-tenant-key"

        resp_missing = client.post(
            "/api/eval/conversations",
            json={"awb": "AWB-MISSING", "tms_api_key": "eval-tenant-key"},
        )
        assert resp_missing.status_code == 404

        resp_bad_key = client.post(
            "/api/eval/conversations",
            json={"awb": "AWB-EVAL-1", "tms_api_key": "bad-key"},
        )
        assert resp_bad_key.status_code == 401

        resp_msg = client.post(
            "/api/eval/conversations/conv-1/messages",
            json={"text": "Kal dopahar bhej do"},
        )
        assert resp_msg.status_code == 501

        resp_invalid = client.post(
            "/api/eval/conversations/conv-1/messages",
            json={},
        )
        assert resp_invalid.status_code == 422
