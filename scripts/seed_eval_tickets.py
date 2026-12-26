import argparse
import json
import sys
from pathlib import Path
from typing import Any

from sqlalchemy.dialects.postgresql import insert as pg_insert

ROOT_DIR = Path(__file__).resolve().parents[1]
BACKEND_DIR = ROOT_DIR / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.db.models import EvalResolvedTicket
from app.db.session import SessionLocal


def seed_tickets(input_path: Path) -> int:
    rows = [
        json.loads(line)
        for line in input_path.read_text(encoding="utf-8").splitlines()
        if line.strip()
    ]
    if not rows:
        return 0
    payloads: list[dict[str, Any]] = []
    for row in rows:
        payloads.append(
            {
                "conversation_id": str(row["conversation_id"]),
                "awb": str(row["awb"]),
                "action": str(row["action"]),
                "language": str(row["language"]),
                "brand": str(row["brand"]),
                "reason_code": str(row["reason_code"]),
                "passed": bool(row.get("passed", True)),
                "failure_reason": row.get("failure_reason"),
                "latency_sec": float(row.get("latency_sec") or 0.0),
                "input_tokens": int(row.get("input_tokens") or 0),
                "output_tokens": int(row.get("output_tokens") or 0),
                "cost_inr": float(row.get("cost_inr") or 0.0),
                "opening_message": str(row.get("opening_message") or ""),
                "customer_turns": list(row.get("customer_turns") or []),
                "agent_replies": list(row.get("agent_replies") or []),
                "writes": list(row.get("writes") or []),
                "conv_status": row.get("conv_status"),
                "shipment_status": row.get("shipment_status"),
                "gold": dict(row.get("gold") or {}),
            }
        )

    with SessionLocal() as db:
        for data in payloads:
            update_cols = {k: v for k, v in data.items() if k != "conversation_id"}
            stmt = (
                pg_insert(EvalResolvedTicket)
                .values(**data)
                .on_conflict_do_update(
                    index_elements=[EvalResolvedTicket.conversation_id],
                    set_=update_cols,
                )
            )
            db.execute(stmt)
        db.commit()
    return len(payloads)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--input",
        type=str,
        default=str(ROOT_DIR / "data" / "eval_traces_full_300.jsonl"),
    )
    args = parser.parse_args()
    count = seed_tickets(Path(args.input))
    print(f"SEEDED_EVAL_TICKETS={count}")


if __name__ == "__main__":
    main()
