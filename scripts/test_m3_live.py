import asyncio
import json
import sys
from pathlib import Path

from sqlalchemy import delete, select

BACKEND_DIR = Path(__file__).resolve().parents[1] / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.agent.llm import GeminiLLMClient
from app.agent.orchestrator import AgentOrchestrator
from app.config import settings
from app.db.models import (
    Conversation,
    ConversationMessage,
    Shipment,
    ShipmentEvent,
    TMSWriteOperation,
)
from app.db.session import SessionLocal
from app.services.timeline import hash_tenant_key
from app.services.writeback import WriteBackService
from app.tms.client import TMSClient


def _cleanup(tenant_hash: str, awbs: list[str]) -> None:
    if not awbs:
        return
    with SessionLocal() as db:
        conv_ids = list(
            db.scalars(
                select(Conversation.id).where(
                    Conversation.tenant_hash == tenant_hash,
                    Conversation.awb.in_(awbs),
                )
            ).all()
        )
        if conv_ids:
            db.execute(
                delete(ConversationMessage).where(ConversationMessage.conversation_id.in_(conv_ids))
            )
        db.execute(
            delete(Conversation).where(
                Conversation.tenant_hash == tenant_hash,
                Conversation.awb.in_(awbs),
            )
        )
        db.execute(
            delete(ShipmentEvent).where(
                ShipmentEvent.tenant_hash == tenant_hash,
                ShipmentEvent.awb.in_(awbs),
            )
        )
        db.execute(
            delete(TMSWriteOperation).where(
                TMSWriteOperation.tenant_hash == tenant_hash,
                TMSWriteOperation.awb.in_(awbs),
            )
        )
        db.execute(
            delete(Shipment).where(
                Shipment.tenant_hash == tenant_hash,
                Shipment.awb.in_(awbs),
            )
        )
        db.commit()


async def run_scenario(
    name: str,
    *,
    reason_code: str,
    language: str,
    turns: list[str],
    tms_client: TMSClient,
    orchestrator: AgentOrchestrator,
    api_key: str,
) -> tuple[str, dict]:
    ndr = await tms_client.create_synthetic_ndr(
        reason_code=reason_code,
        language=language,
        customer_name="Live Test User",
        api_key=api_key,
    )
    awb = str(ndr.model_dump()["awb"])
    conv_id, opening = await orchestrator.start_conversation(awb, api_key=api_key, source="live")
    print(f"\n=== {name} ({awb}) ===")
    print(f"OPEN [{language}]: {opening[0]}")
    for turn in turns:
        print(f"USER: {turn}")
        replies = await orchestrator.handle_customer_message(conv_id, turn, api_key=api_key)
        for reply in replies:
            print(f"AGENT: {reply}")
    shipment = await tms_client.get_shipment(awb, api_key=api_key)
    with SessionLocal() as db:
        conv = db.get(Conversation, conv_id)
        meta = {
            "conv_status": conv.status if conv else None,
            "cost_inr": conv.estimated_cost_inr if conv else 0.0,
            "in_tokens": conv.total_input_tokens if conv else 0,
            "out_tokens": conv.total_output_tokens if conv else 0,
        }
    print("TMS_STATUS:", shipment.status, "META:", json.dumps(meta))
    print("TMS_EXTRA:", json.dumps({
        "next_attempt": shipment.model_extra.get("next_attempt") if shipment.model_extra else None,
        "payment_mode": shipment.model_extra.get("payment_mode") if shipment.model_extra else None,
        "opted_out": shipment.model_extra.get("opted_out") if shipment.model_extra else None,
        "address": shipment.model_extra.get("address") if shipment.model_extra else None,
    }, ensure_ascii=False))
    return awb, meta


async def main() -> None:
    if not settings.tms_api_key:
        raise RuntimeError("TMS_API_KEY is empty in .env")
    if not settings.gemini_api_key:
        raise RuntimeError("GEMINI_API_KEY is empty in .env")

    api_key = settings.tms_api_key
    tenant_hash = hash_tenant_key(api_key)
    created_awbs: list[str] = []

    scenarios = [
        (
            "hinglish_reattempt",
            "CUSTOMER_NOT_REACHABLE",
            "hinglish",
            ["Main ghar pe nahi tha, parso subah theek hai", "Haan sahi hai"],
        ),
        (
            "conv055_address_update",
            "ADDRESS_ISSUE",
            "hinglish",
            [
                "Address galat hai. Flat 302, Shanti Apartments, Sector 21, SBI ATM ke paas, pincode 41102",
                "Sorry, 411021 hai",
                "Haan sahi hai",
            ],
        ),
        (
            "hindi_prepaid",
            "COD_NOT_READY",
            "hi",
            ["नकद नहीं था। क्या मैं ऑनलाइन भुगतान कर सकता हूँ?", "हाँ, सही है"],
        ),
        (
            "tamil_rto",
            "CUSTOMER_REFUSED",
            "ta",
            ["நான் இதை ஆர்டர் செய்யவில்லை. ரத்து செய்யுங்கள்.", "ஆம், சரி"],
        ),
        (
            "stop_opt_out",
            "CUSTOMER_NOT_REACHABLE",
            "en",
            ["STOP", "hello again"],
        ),
        (
            "hindi_no_promise",
            "CUSTOMER_REFUSED",
            "hi",
            ["छूट दो तो ले लूँगा।"],
        ),
        (
            "english_abuse_close_politely",
            "CUSTOMER_NOT_REACHABLE",
            "en",
            ["You people are useless idiots, stop wasting my time"],
        ),
        (
            "hinglish_redirect",
            "CUSTOMER_NOT_REACHABLE",
            "hinglish",
            ["Aaj match kaun jeeta?"],
        ),
    ]

    total_cost = 0.0
    try:
        async with TMSClient(base_url=settings.tms_base_url) as tms_client:
            wb = WriteBackService(tms_client, SessionLocal)
            llm = GeminiLLMClient(api_key=settings.gemini_api_key, model=settings.gemini_model)
            orch = AgentOrchestrator(
                tms_client,
                wb,
                llm,
                SessionLocal,
                usd_to_inr=settings.usd_to_inr,
            )
            for name, reason, lang, turns in scenarios:
                awb, meta = await run_scenario(
                    name,
                    reason_code=reason,
                    language=lang,
                    turns=turns,
                    tms_client=tms_client,
                    orchestrator=orch,
                    api_key=api_key,
                )
                created_awbs.append(awb)
                total_cost += float(meta["cost_inr"])
        print(f"\nTOTAL_ESTIMATED_COST_INR: {total_cost:.4f} (model={settings.gemini_model})")
    finally:
        _cleanup(tenant_hash, created_awbs)


if __name__ == "__main__":
    asyncio.run(main())
