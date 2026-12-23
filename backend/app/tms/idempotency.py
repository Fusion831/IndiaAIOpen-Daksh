import hashlib
import json
import uuid
from typing import Any


def canonicalize_payload(payload: dict[str, Any] | None) -> str:
    if payload is None:
        return "{}"
    return json.dumps(payload, sort_keys=True, separators=(",", ":"), ensure_ascii=True)


def generate_deterministic_idempotency_key(
    method: str,
    path: str,
    payload: dict[str, Any] | None = None,
) -> str:
    material = f"{method.upper()}:{path}:{canonicalize_payload(payload)}"
    digest = hashlib.sha256(material.encode("utf-8")).hexdigest()
    return f"tms-{digest[:32]}"


def generate_unique_idempotency_key() -> str:
    return f"tms-{uuid.uuid4().hex}"
