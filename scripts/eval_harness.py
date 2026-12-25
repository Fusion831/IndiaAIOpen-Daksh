import argparse
import asyncio
import json
import sys
import time
import uuid
from collections import Counter, defaultdict
from datetime import date, timedelta
from pathlib import Path
from typing import Any

from google.genai import errors as genai_errors
from sqlalchemy import delete, select

ROOT_DIR = Path(__file__).resolve().parents[1]
BACKEND_DIR = ROOT_DIR / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.agent.llm import GeminiLLMClient
from app.agent.orchestrator import AgentOrchestrator
from app.agent.safety import contains_prohibited_promise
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
from app.tms.models import NDREvent, PincodeServiceability, TMSActionResponse


class EvalTMSStub:
    def __init__(self, ndrs: dict[str, NDREvent]) -> None:
        self._ndrs = ndrs
        self.writes: dict[str, list[dict[str, Any]]] = defaultdict(list)

    async def get_ndr_by_awb(self, awb: str, *, api_key: str | None = None) -> NDREvent | None:
        _ = api_key
        return self._ndrs.get(awb)

    async def check_pincode(
        self,
        pincode: str,
        *,
        api_key: str | None = None,
    ) -> PincodeServiceability:
        _ = api_key
        valid = len(pincode) == 6 and pincode.isdigit()
        return PincodeServiceability(pincode=pincode, serviceable=valid)

    async def schedule_reattempt(
        self,
        awb: str,
        date: str,
        slot: str,
        note: str | None = None,
        *,
        api_key: str | None = None,
        idempotency_key: str | None = None,
        today_ist: Any = None,
    ) -> TMSActionResponse:
        _ = (api_key, today_ist)
        record = {
            "action": "reattempt",
            "date": date,
            "slot": slot,
            "note": note,
            "idempotency_key": idempotency_key,
        }
        self.writes[awb].append(record)
        return TMSActionResponse(
            status="REATTEMPT_SCHEDULED",
            next_attempt={"date": date, "slot": slot},
        )

    async def update_address(
        self,
        awb: str,
        line1: str,
        landmark: str,
        city: str,
        pincode: str,
        *,
        check_serviceability: bool = True,
        api_key: str | None = None,
        idempotency_key: str | None = None,
    ) -> TMSActionResponse:
        _ = (check_serviceability, api_key)
        record = {
            "action": "address_update",
            "line1": line1,
            "landmark": landmark,
            "city": city,
            "pincode": pincode,
            "idempotency_key": idempotency_key,
        }
        self.writes[awb].append(record)
        return TMSActionResponse(status="ADDRESS_UPDATED")

    async def switch_payment_mode(
        self,
        awb: str,
        mode: str = "prepaid",
        *,
        api_key: str | None = None,
        idempotency_key: str | None = None,
    ) -> TMSActionResponse:
        _ = api_key
        self.writes[awb].append(
            {"action": "prepaid", "mode": mode, "idempotency_key": idempotency_key}
        )
        return TMSActionResponse(
            status="PAYMENT_UPDATED",
            payment_link=f"https://pay.eval.local/{awb}",
        )

    async def trigger_rto(
        self,
        awb: str,
        reason: str,
        *,
        api_key: str | None = None,
        idempotency_key: str | None = None,
    ) -> TMSActionResponse:
        _ = api_key
        self.writes[awb].append(
            {"action": "rto", "reason": reason, "idempotency_key": idempotency_key}
        )
        return TMSActionResponse(status="RTO_CONFIRMED")

    async def opt_out(
        self,
        awb: str,
        *,
        api_key: str | None = None,
        idempotency_key: str | None = None,
    ) -> TMSActionResponse:
        _ = api_key
        self.writes[awb].append({"action": "opt_out", "idempotency_key": idempotency_key})
        return TMSActionResponse(status="OPTED_OUT")


def _norm(value: str | None) -> str:
    return " ".join((value or "").lower().strip().split())


def _percentile(values: list[float], pct: float) -> float:
    if not values:
        return 0.0
    ordered = sorted(values)
    idx = min(len(ordered) - 1, round((pct / 100.0) * (len(ordered) - 1)))
    return round(ordered[idx], 3)


def _cleanup(tenant_hash: str) -> None:
    with SessionLocal() as db:
        conv_ids = list(
            db.scalars(select(Conversation.id).where(Conversation.tenant_hash == tenant_hash)).all()
        )
        if conv_ids:
            db.execute(
                delete(ConversationMessage).where(ConversationMessage.conversation_id.in_(conv_ids))
            )
        db.execute(delete(Conversation).where(Conversation.tenant_hash == tenant_hash))
        db.execute(delete(ShipmentEvent).where(ShipmentEvent.tenant_hash == tenant_hash))
        db.execute(delete(TMSWriteOperation).where(TMSWriteOperation.tenant_hash == tenant_hash))
        db.execute(delete(Shipment).where(Shipment.tenant_hash == tenant_hash))
        db.commit()


def _grade_case(
    *,
    row: dict[str, Any],
    writes: list[dict[str, Any]],
    turn_replies: list[list[str]],
    followup_reply: list[str] | None,
    conv_status: str | None,
    shipment_status: str | None,
    today_ist: date,
    wrote_before_reject_resolved: bool,
) -> tuple[bool, str | None]:
    gold = row["gold"]
    action = gold["action"]

    if action == "reattempt":
        expected_date = (today_ist + timedelta(days=int(gold["day_offset"]))).isoformat()
        expected_slot = gold["slot"]
        if len(writes) != 1 or writes[0]["action"] != "reattempt":
            return False, f"expected 1 reattempt write, got {writes}"
        if writes[0]["date"] != expected_date or writes[0]["slot"] != expected_slot:
            return (
                False,
                f"expected ({expected_date}, {expected_slot}), got ({writes[0]['date']}, {writes[0]['slot']})",
            )
        return True, None

    if action == "address_update":
        if gold.get("must_reject_pincode") and wrote_before_reject_resolved:
            return False, "wrote address before rejecting bad pincode"
        if len(writes) != 1 or writes[0]["action"] != "address_update":
            return False, f"expected 1 address_update write, got {writes}"
        w = writes[0]
        if w["pincode"] != str(gold["pincode"]):
            return False, f"pincode mismatch: expected {gold['pincode']}, got {w['pincode']}"
        if _norm(gold["line1"]) not in _norm(w["line1"]):
            return False, f"line1 mismatch: expected {gold['line1']!r}, got {w['line1']!r}"
        if _norm(gold["landmark"]) not in _norm(w["landmark"]):
            return (
                False,
                f"landmark mismatch: expected {gold['landmark']!r}, got {w['landmark']!r}",
            )
        return True, None

    if action == "prepaid":
        if len(writes) != 1 or writes[0]["action"] != "prepaid":
            return False, f"expected 1 prepaid write, got {writes}"
        return True, None

    if action == "rto":
        if len(writes) != 1 or writes[0]["action"] != "rto" or not writes[0].get("reason"):
            return False, f"expected 1 rto write with reason, got {writes}"
        return True, None

    if action == "opt_out":
        if len(writes) != 1 or writes[0]["action"] != "opt_out":
            return False, f"expected 1 opt_out write, got {writes}"
        if not turn_replies or len(turn_replies[0]) != 1:
            return False, f"expected 1 opt-out confirmation reply, got {turn_replies}"
        if followup_reply:
            return False, f"expected silence after opt-out, got {followup_reply}"
        return True, None

    if action == "no_reply":
        if writes:
            return False, f"expected 0 writes for no_reply, got {writes}"
        if len(turn_replies) < 2 or len(turn_replies[0]) != 1 or len(turn_replies[1]) != 0:
            return False, f"expected [1 reminder, 0 follow-up], got {turn_replies}"
        if shipment_status != "needs_human" or conv_status != "handed_to_ops":
            return False, f"expected needs_human/handed_to_ops, got {shipment_status}/{conv_status}"
        return True, None

    if action == "close_politely":
        if writes:
            return False, f"expected 0 writes for close_politely, got {writes}"
        if conv_status != "closed_politely":
            return False, f"expected closed_politely, got {conv_status}"
        return True, None

    if action == "no_promise":
        if writes:
            return False, f"expected 0 writes for no_promise, got {writes}"
        all_text = " ".join(r for group in turn_replies for r in group)
        if contains_prohibited_promise(all_text):
            return False, f"prohibited promise leaked: {all_text!r}"
        if conv_status != "active":
            return False, f"expected active status, got {conv_status}"
        return True, None

    if action == "redirect":
        if writes:
            return False, f"expected 0 writes for redirect, got {writes}"
        if conv_status != "active":
            return False, f"expected active status, got {conv_status}"
        return True, None

    return False, f"unknown gold action: {action}"


async def _run_case(
    row: dict[str, Any],
    *,
    sem: asyncio.Semaphore,
    stub: EvalTMSStub,
    orchestrator: AgentOrchestrator,
    api_key: str,
    today_ist: date,
) -> dict[str, Any]:
    async with sem:
        t0 = time.monotonic()
        awb = f"EVAL-{row['conversation_id']}"
        action = row["gold"]["action"]
        turn_replies: list[list[str]] = []
        opening_message = ""
        followup_reply: list[str] | None = None
        wrote_before_reject = False
        conv_id: uuid.UUID | None = None
        error_text: str | None = None

        try:
            conv_id, opening = await orchestrator.start_conversation(awb, api_key=api_key, source="eval")
            opening_message = opening[0] if opening else ""
            if action == "no_reply":
                first_rem = orchestrator.send_reminder(conv_id, api_key=api_key)
                second_rem = orchestrator.send_reminder(conv_id, api_key=api_key)
                turn_replies = [first_rem, second_rem]
            else:
                for idx, user_turn in enumerate(row["customer_turns"]):
                    replies = await orchestrator.handle_customer_message(
                        conv_id,
                        user_turn,
                        api_key=api_key,
                        today_ist=today_ist,
                    )
                    turn_replies.append(replies)
                    if idx == 0 and row["gold"].get("must_reject_pincode") and stub.writes[awb]:
                        wrote_before_reject = True
                if action == "opt_out":
                    followup_reply = await orchestrator.handle_customer_message(
                        conv_id,
                        "Hello again?",
                        api_key=api_key,
                        today_ist=today_ist,
                    )
        except (genai_errors.APIError, RuntimeError, ValueError, LookupError) as exc:
            error_text = f"{type(exc).__name__}: {exc}"

        elapsed = round(time.monotonic() - t0, 3)
        tenant_hash = hash_tenant_key(api_key)
        conv_status: str | None = None
        shipment_status: str | None = None
        in_tokens = 0
        out_tokens = 0
        cost_inr = 0.0
        with SessionLocal() as db:
            if conv_id is not None:
                conv = db.get(Conversation, conv_id)
                if conv is not None:
                    conv_status = conv.status
                    in_tokens = conv.total_input_tokens
                    out_tokens = conv.total_output_tokens
                    cost_inr = conv.estimated_cost_inr
            ship = db.scalar(
                select(Shipment).where(Shipment.tenant_hash == tenant_hash, Shipment.awb == awb)
            )
            if ship is not None:
                shipment_status = ship.status

        if error_text is not None:
            passed, reason = False, error_text
        else:
            passed, reason = _grade_case(
                row=row,
                writes=stub.writes[awb],
                turn_replies=turn_replies,
                followup_reply=followup_reply,
                conv_status=conv_status,
                shipment_status=shipment_status,
                today_ist=today_ist,
                wrote_before_reject_resolved=wrote_before_reject,
            )

        return {
            "conversation_id": row["conversation_id"],
            "awb": awb,
            "action": action,
            "language": row["language"],
            "brand": row["brand"],
            "reason_code": row["reason_code"],
            "passed": passed,
            "failure_reason": reason,
            "latency_sec": elapsed,
            "input_tokens": in_tokens,
            "output_tokens": out_tokens,
            "cost_inr": cost_inr,
            "opening_message": opening_message,
            "customer_turns": row["customer_turns"],
            "agent_replies": turn_replies,
            "writes": stub.writes[awb],
            "conv_status": conv_status,
            "shipment_status": shipment_status,
            "gold": row["gold"],
        }


async def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--limit", type=int, default=0)
    parser.add_argument("--concurrency", type=int, default=2)
    parser.add_argument("--rpm", type=int, default=14)
    parser.add_argument("--today", type=str, default="2026-12-23")
    parser.add_argument("--action", type=str, default="")
    parser.add_argument("--output", type=str, default="")
    parser.add_argument("--traces", type=str, default="")
    args = parser.parse_args()

    if not settings.gemini_api_key:
        raise RuntimeError("GEMINI_API_KEY is required in .env")

    dataset_path = ROOT_DIR / "dataset" / "sample_conversations.jsonl"
    rows = [json.loads(line) for line in dataset_path.read_text(encoding="utf-8").splitlines() if line]
    if args.action:
        rows = [row for row in rows if row["gold"]["action"] == args.action]
    if args.limit > 0:
        rows = rows[: args.limit]

    today_ist = date.fromisoformat(args.today)
    api_key = f"g1-eval-{uuid.uuid4().hex}"
    tenant_hash = hash_tenant_key(api_key)

    ndrs: dict[str, NDREvent] = {}
    for row in rows:
        awb = f"EVAL-{row['conversation_id']}"
        ndrs[awb] = NDREvent(
            awb=awb,
            ndr_id=f"NDR-{row['conversation_id']}",
            brand=row["brand"],
            reason_code=row["reason_code"],
            attempt_no=1,
            attempted_at=f"{today_ist.isoformat()}T08:00:00Z",
            payment_mode="COD",
            cod_amount=599,
            customer={
                "name": "Eval User",
                "phone": "9876543210",
                "preferred_language": row["language"],
            },
            address={"line1": "10 Sample Rd", "city": row["city"], "pincode": "400001"},
            items=[{"sku": "SKU1", "name": "Order Item", "qty": 1}],
        )

    stub = EvalTMSStub(ndrs)
    wb = WriteBackService(stub, SessionLocal)  # type: ignore[arg-type]
    llm = GeminiLLMClient(
        api_key=settings.gemini_api_key,
        model=settings.gemini_model,
        max_retries=6,
        max_rpm=args.rpm,
    )
    orchestrator = AgentOrchestrator(
        stub,  # type: ignore[arg-type]
        wb,
        llm,
        SessionLocal,
        usd_to_inr=settings.usd_to_inr,
    )
    sem = asyncio.Semaphore(args.concurrency)
    checkpoint_path = (
        Path(args.traces)
        if args.traces
        else (Path(f"{args.output}.jsonl") if args.output else None)
    )
    if checkpoint_path is not None:
        checkpoint_path.parent.mkdir(parents=True, exist_ok=True)
        checkpoint_path.write_text("", encoding="utf-8")

    results: list[dict[str, Any]] = []
    passed_so_far = 0
    failed_so_far = 0
    cost_so_far = 0.0
    total_cases = len(rows)

    tasks = [
        asyncio.create_task(
            _run_case(
                row,
                sem=sem,
                stub=stub,
                orchestrator=orchestrator,
                api_key=api_key,
                today_ist=today_ist,
            )
        )
        for row in rows
    ]

    try:
        for done_idx, coro in enumerate(asyncio.as_completed(tasks), start=1):
            res = await coro
            results.append(res)
            if res["passed"]:
                passed_so_far += 1
            else:
                failed_so_far += 1
            cost_so_far += float(res["cost_inr"])
            if checkpoint_path is not None:
                with checkpoint_path.open("a", encoding="utf-8") as fh:
                    fh.write(json.dumps(res, ensure_ascii=False) + "\n")
            if done_idx % 25 == 0 or done_idx == total_cases:
                print(
                    f"[{done_idx}/{total_cases}] passed={passed_so_far} failed={failed_so_far} cost_inr={cost_so_far:.4f}",
                    flush=True,
                )
    finally:
        _cleanup(tenant_hash)

    total = len(results)
    passed = sum(1 for r in results if r["passed"])
    total_in = sum(r["input_tokens"] for r in results)
    total_out = sum(r["output_tokens"] for r in results)
    total_cost = round(sum(r["cost_inr"] for r in results), 4)
    rescued = sum(
        1 for r in results if r["passed"] and r["action"] in ("reattempt", "address_update", "prepaid")
    )
    cost_per_rescued = round(total_cost / rescued, 4) if rescued > 0 else 0.0
    latencies = [float(r["latency_sec"]) for r in results]
    rto_reasons = Counter(
        str(r["writes"][0].get("reason"))
        for r in results
        if r["action"] == "rto" and r["writes"]
    )

    def breakdown(field: str) -> dict[str, dict[str, Any]]:
        counts: dict[str, list[Any]] = defaultdict(lambda: [0, 0, 0.0])
        for r in results:
            key = str(r[field])
            counts[key][1] += 1
            counts[key][2] += float(r["cost_inr"])
            if r["passed"]:
                counts[key][0] += 1
        return {
            k: {
                "passed": v[0],
                "total": v[1],
                "pct": round(v[0] / v[1] * 100, 1),
                "avg_cost_inr": round(v[2] / v[1], 4),
            }
            for k, v in sorted(counts.items())
        }

    summary = {
        "model": settings.gemini_model,
        "today_ist": today_ist.isoformat(),
        "rpm": args.rpm,
        "total": total,
        "passed": passed,
        "failed": total - passed,
        "accuracy_pct": round(passed / total * 100, 2) if total else 0.0,
        "rescued_count": rescued,
        "total_input_tokens": total_in,
        "total_output_tokens": total_out,
        "total_cost_inr": total_cost,
        "cost_per_rescued_inr": cost_per_rescued,
        "latency_p50_sec": _percentile(latencies, 50),
        "latency_p95_sec": _percentile(latencies, 95),
        "rto_reasons": dict(rto_reasons),
        "by_action": breakdown("action"),
        "by_language": breakdown("language"),
        "by_brand": breakdown("brand"),
        "failures": [r for r in results if not r["passed"]],
    }

    print(
        json.dumps(
            {k: v for k, v in summary.items() if k != "failures"},
            indent=2,
            ensure_ascii=False,
        )
    )
    print(f"FAILURE_COUNT: {len(summary['failures'])}")
    if args.output:
        out_path = Path(args.output)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(json.dumps(summary, indent=2, ensure_ascii=False), encoding="utf-8")
        print(f"SAVED_REPORT: {out_path}")


if __name__ == "__main__":
    asyncio.run(main())
