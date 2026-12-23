import asyncio
import json
import sys
from datetime import datetime, timedelta
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1] / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.config import settings
from app.tms.client import TMSClient
from app.tms.idempotency import generate_deterministic_idempotency_key
from app.tms.models import IST


def pick_valid_reattempt_date() -> str:
    candidate = datetime.now(IST).date() + timedelta(days=1)
    if candidate.weekday() == 6:
        candidate += timedelta(days=1)
    return candidate.isoformat()


async def main() -> None:
    async with TMSClient(base_url=settings.tms_base_url) as client:
        api_key = settings.tms_api_key
        created_tenant = False
        if not api_key:
            tenant = await client.create_sandbox_tenant("indiaopen-m2-smoke")
            print("tenant_keys:", sorted(tenant.model_dump().keys()))
            api_key = tenant.resolved_api_key or ""
            created_tenant = True
            if not api_key:
                raise RuntimeError("Tenant response did not include an API key")

        print("using_fresh_tenant:", created_tenant)

        synthetic = await client.create_synthetic_ndr(
            reason_code="CUSTOMER_NOT_REACHABLE",
            language="hinglish",
            customer_name="Smoke Test User",
            api_key=api_key,
        )
        synthetic_dump = synthetic.model_dump()
        print("synthetic_ndr_keys:", sorted(synthetic_dump.keys()))
        print("synthetic_ndr_sample:", json.dumps(synthetic_dump, default=str))

        page1 = await client.list_ndrs(status="open", page=1, per_page=50, api_key=api_key)
        page1_dump = page1.model_dump()
        print("ndr_page_keys:", sorted(page1_dump.keys()))
        print("ndr_page_next_page:", page1.next_page)
        page1_events = page1.get_events()
        print("ndr_page_event_count:", len(page1_events))
        if page1_events:
            print("ndr_event_keys:", sorted(page1_events[0].model_dump().keys()))

        awb = str(synthetic_dump.get("awb") or (page1_events[0].awb if page1_events else ""))
        if not awb:
            raise RuntimeError("No AWB returned by synthetic NDR or list_ndrs")

        all_open = await client.fetch_all_ndrs(status="open", per_page=50, api_key=api_key)
        print("fetch_all_ndrs_count:", len(all_open))

        shipment = await client.get_shipment(awb, api_key=api_key)
        shipment_dump = shipment.model_dump()
        print("shipment_keys:", sorted(shipment_dump.keys()))
        print("shipment_timeline_len_before:", len(shipment.timeline))
        if shipment.timeline:
            print("timeline_event_sample:", json.dumps(shipment.timeline[-1], default=str))

        pincode_value = "110075"
        if page1_events and isinstance(page1_events[0].address, dict):
            pincode_value = str(page1_events[0].address.get("pincode") or pincode_value)
        pin = await client.check_pincode(pincode_value, api_key=api_key)
        print("pincode_response:", json.dumps(pin.model_dump(), default=str))
        print("pincode_is_serviceable:", pin.is_serviceable)

        reattempt_date = pick_valid_reattempt_date()
        idem_key = generate_deterministic_idempotency_key(
            "POST",
            f"/v1/shipments/{awb}/reattempt",
            {"date": reattempt_date, "slot": "afternoon", "note": "M2 smoke test"},
        )
        first = await client.schedule_reattempt(
            awb,
            reattempt_date,
            "afternoon",
            "M2 smoke test",
            api_key=api_key,
            idempotency_key=idem_key,
        )
        second = await client.schedule_reattempt(
            awb,
            reattempt_date,
            "afternoon",
            "M2 smoke test",
            api_key=api_key,
            idempotency_key=idem_key,
        )
        print("reattempt_first:", json.dumps(first.model_dump(), default=str))
        print("reattempt_second:", json.dumps(second.model_dump(), default=str))

        shipment_after = await client.get_shipment(awb, api_key=api_key)
        print("shipment_timeline_len_after:", len(shipment_after.timeline))
        print("reattempt_timeline_entries:", [
            event for event in shipment_after.timeline if "reattempt" in json.dumps(event).lower()
        ])


if __name__ == "__main__":
    asyncio.run(main())
