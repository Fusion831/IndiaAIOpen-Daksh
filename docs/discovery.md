# Dellivery NDR Rescue Pilot — Discovery & Scoping Note

**Prepared by:** Forward Deployed Engineer (5-Day Placement)  
**Audience:** Daksh (Head of Last-Mile Ops), Pragati (Gurugram NDR Desk), Chaitanya (TMS Engineering), Soumya (Finance & Legal)  
**Pilot Scope:** 10 D2C COD brands · 2,000 failed deliveries (`₹18.5L` COD value at risk)

---

## 1. The Pitch

Roughly **1 in 5 COD orders fails on the first try**. Each failure that bounces back (RTO) costs **₹150–₹200 in wasted two-way freight**, pushing brands to churn. Our 40-person Gurugram desk calls customers from spreadsheets, reaching only **35%**—often *after* the courier has already marked the order for return.

Our 5-day pilot ships a **WhatsApp-style chat assistant** that reaches every failed delivery **within 30 minutes** in English, Hinglish, Hindi, or Tamil, confirms a fix (new slot, corrected address, or online payment), and safely updates the TMS before the next run—while giving Pragati's team full visibility and one-click takeover.

---

## 2. What the Pilot Data Shows (`2,000` NDR Events)

| Failure Reason | Count | % | Primary Fix |
|:---|:---:|:---:|:---|
| `CUSTOMER_NOT_REACHABLE` | 757 | 37.9% | Reschedule delivery slot |
| `ADDRESS_ISSUE` | 462 | 23.1% | Collect landmark + verify 6-digit pincode |
| `FUTURE_DELIVERY_REQUESTED` | 270 | 13.5% | Book future date within `+3` days (IST) |
| `CUSTOMER_REFUSED` | 266 | 13.3% | Confirm RTO cleanly, no argument |
| `COD_NOT_READY` | 245 | 12.3% | Switch COD to prepaid payment link |

- **86.7% recoverable (`1,734 / 2,000`):** Only `266` (`13.3%`) are refusals. **50.8% (`1,015`) are already on Attempt 2**—one miss sends them straight back.
- **Language gap:** In the 300 sample chats, replies span English (`94`, `31.3%`), Hinglish (`88`, `29.3%`), Hindi Devanagari (`69`, `23.0%`), and Tamil script (`49`, `16.3%`). **30.7% (`613 / 2,000`) have no saved language preference**, so the agent must detect and adapt dynamically.

---

## 3. Stakeholders & Users

| Team | Today's Pain | What This Pilot Delivers |
|:---|:---|:---|
| **Ops & Desk** *(Daksh, Pragati)* | Spreadsheet lag; 65% unreached; repetitive calls & angry customers. | `<30 min` outreach, single Control Tower, and one-click **Human Takeover**. |
| **TMS Engineering** *(Chaitanya)* | `30 req/min` cap, dropped webhooks, random `500`s, past double-booking bug. | Polling + webhook fallback, rate limiting, pincode pre-check, `Idempotency-Key` dedupe. |
| **Finance** *(Soumya)* | ₹150–₹200 lost per RTO; automation must stay **under ₹10 / rescued order**. | Live token cost tracking; pilot eval runs at **₹0.0851 / rescue** (~117× under cap). |
| **Legal & Brands** *(Soumya)* | No PII in AI logs; instant `STOP`; past 10% unauthorized discount cost Dellivery. | Code-level PII masking, permanent `STOP` opt-out, hard no-promise guards. |
| **Customers** | Unknown calls; English-only messages despite mixed regional preferences. | Instant chat in the exact language they type—even if they switch mid-thread. |

---

## 4. Today's Process vs. The Pilot Workflow

**Today (Manual):**  
`Delivery fails` → `Exported to spreadsheet hours later` → `40-person desk dials manually` → `35% reached (often too late)` → `Manual TMS entry (prone to typos/unserviceable pincodes)` → `31% RTO rate`.

**With NDR Rescue (Automated + Human Safety Net):**
1. **Catch every failure:** Poll the paginated TMS feed (and listen to webhooks) so dropped webhooks never lose a shipment.
2. **Message within 30 minutes:** Send a tailored opening message based on *why* delivery failed—not a generic blast—using the brand's approved tone and language.
3. **Fix with guardrails:**
   - *Unreachable / Later date:* Book `morning`, `afternoon`, or `evening` between today and +3 days (IST), automatically skipping Sundays.
   - *Wrong address:* Collect house/flat, landmark, city, and 6-digit pincode, check live TMS serviceability *first*, and ask again if unserviceable.
   - *No cash ready:* Offer an online prepaid payment link (never a discount).
   - *Refused / "Not ordered" / Abusive:* Confirm RTO cleanly without arguing, or close politely.
   - *No reply:* Send **one** polite reminder, then hand off to Pragati's team—no spam.
4. **Update TMS once, safely:** After the customer confirms, write back synchronously with a unique `Idempotency-Key` and record every step on an append-only shipment timeline.

---

## 5. Success Metrics & Week 1 Measurement Plan

### 5.1 4-Week Pilot Targets

| Metric | Today's Baseline | 4-Week Target | How We Measure It |
|:---|:---:|:---:|:---|
| **Pilot Brand RTO Rate** | `31%` | **`< 24%`** | Shipments marked `rto_confirmed` / total pilot COD orders |
| **Re-attempt Success Rate** | Manual baseline | **`> 70%`** | Rescheduled / fixed-address orders delivered on next run |
| **First Customer Contact** | Hours (spreadsheet lag) | **`< 30 min`** | `conversation_started` minus `ndr_received` timestamp |
| **Median Time to Resolve** | Hours / missed cutoff | **`< 2 hours`** | `resolved_at` minus `ndr_received` in Ops Console KPIs |
| **Cost per Rescued Shipment** | Manual call center cost | **`< ₹10.00`** | Live token spend / rescued shipments *(pilot eval: `₹0.085`)* |
| **Double Bookings / Policy Breaches** | Happened last quarter | **`0`** | Unique `Idempotency-Key` ledger + safety guard audit log |

### 5.2 What We Measure in Week 1 (And How It Changes)

| Metric | Week 1 Focus | Why It Matters | How It Evolves |
|:---|:---|:---|:---|
| **Contact Rate** | % of NDRs where customer replies | If <40%, opening messages need work | Week 2-4: optimize per failure reason |
| **Resolution Rate** | % of conversations reaching confirmed outcome | Core success signal | Week 2-4: segment by brand, language, failure type |
| **Time to First Response** | Agent reply latency after customer message | <5 sec target; impacts trust | Week 2-4: watch for spikes during evening surge |
| **Human Takeover Rate** | % of chats escalated to Pragati's team | >30% means AI is struggling | Week 2-4: tune prompts, add fallback flows |
| **Language Detection Accuracy** | % where agent responds in customer's language | 31% have no language on file | Week 2-4: expand Tamil/Hindi prompt coverage |
| **Guardrail Trigger Rate** | How often safety blocks fire (STOP, promises, PII) | Should be low but non-zero | Week 2-4: tune thresholds, add brand-specific rules |
| **Cost per Conversation** | Live token spend | Validate ₹10 ceiling is realistic | Week 2-4: optimize prompt length, cache common flows |

**Week 1 decision gate:** If contact rate <40% or takeover rate >30%, pause rollout, fix prompts, re-test on 50 NDRs before resuming.

---

## 6. Scope, Non-Scope & Trade-offs

**In Scope (5-Day Build):** All 5 NDR reasons across 10 brands; WhatsApp-style web chat (EN, Hinglish, Hindi, Tamil); resilient TMS client + live pincode check; 3-pane Ops Console with takeover, masked logs, and per-brand policies; PII masking, `STOP`, and no-promise guards.

**Out of Scope & Accepted Trade-offs:**
- **Meta WhatsApp Business API (BSP):** Template approval takes 2–4 weeks; web chat proves UX now (trade-off: lower open rate than native WhatsApp) and swaps cleanly in Phase 2.
- **Outbound AI voice calls:** Deferred until text recovery proves ROI and DND compliance clears; non-replies escalate to Pragati's desk after 1 reminder.
- **Refunds, discounts, or order edits:** Strictly forbidden by brand and legal policy (never offered).
- **TMS rewrite:** Legacy rate limits and webhook drops stay; we engineer around them with polling and idempotency.

---

## 7. Key Risks & Mitigations

| Risk | Owner | Mitigation |
|:---|:---|:---|
| TMS `500`s / dropped writes double-book couriers | Chaitanya | Deterministic `Idempotency-Key` persisted before every `POST`; retries reuse the same key. |
| Customer PII leaks into third-party AI logs | Soumya | Regex redaction strips phones/emails/IDs before LLM calls; audit events mask `phone` & `line1`. |
| Hallucinated discount or false write confirmation | Soumya | Post-check guards block promise phrasing and any "confirmed" claim without a TMS write. |
| Messaging after `STOP` or spamming non-replies | Soumya / Daksh | Code-level multilingual `STOP` check runs *before* the LLM, locks thread, 1 reminder max. |
| 5 of 10 pilot brands unseen in 300-chat sample | Pragati / Chaitanya | Rules live in code (not brand examples), per-brand policy config, instant human takeover. |
| AI quota/latency spikes during evening surge | Daksh / Soumya | Rate pacing, retry backoff, visible daily quota counter, graceful fallback to human queue. |

**Key Assumptions:** Sandbox mirrors production TMS behavior; 10 pilot brands approve tone/language rules pre-launch; Pragati's desk is staffed for escalations if text contact rate falls below 50%.

**Bottom line:** 86.7% of failures are recoverable, half are on final attempt, and manual calls reach only 35%. This pilot flips that math in 5 days—safely, cheaply, and with humans in control.
