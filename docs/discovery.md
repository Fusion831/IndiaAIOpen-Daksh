# Dellivery NDR Rescue Pilot — Discovery & Scoping Note

**Prepared by:** Forward Deployed Engineer (5-Day Placement)  
**Audience:** Daksh (Head of Last-Mile Ops), Pragati (Gurugram NDR Desk Lead), Chaitanya (TMS Engineering), Soumya (Finance & Legal)  
**Pilot Scope:** 10 D2C COD brands · 2,000 failed-delivery events (₹18.5L in COD value at risk)

---

## 1. The Pitch in Plain English

Right now, roughly **1 in 5 cash-on-delivery orders fails on the first try**. When a package bounces back to the brand (an RTO), it costs **₹150–₹200 in wasted two-way shipping**, and brands are churning because of it. Our 40-person Gurugram desk works hard calling customers from spreadsheets, but they only reach about **35%** of them—often *after* the courier has already marked the order for return.

Looking at the 2,000 pilot failures, **86.7% (~87%) are fixable problems** (customer didn't pick up, incomplete address, wanted another day, or didn't have cash ready)—only **13.3% (~13%) actually refused the order**. Worse, **half of these shipments (50.8%) are already on Attempt 2**, meaning one more missed window sends them straight back.

**What we are shipping in 5 days:** An automated WhatsApp-style chat assistant that reaches every failed-delivery customer **within 30 minutes** in their own language (English, Hinglish, Hindi, or Tamil), confirms a new slot, fixed address, or online payment, and safely updates the delivery system before the next courier run—while letting Pragati's team watch every chat and step in with one click.

---

## 2. What the Data Tells Us

### 2.1 Failure Breakdown (2,000 NDR Events)

| Failure Reason | Count | % | What Customers Actually Say | Primary Fix |
|:---|:---:|:---:|:---|:---|
| **CUSTOMER_NOT_REACHABLE** | 757 | 37.9% | "Phone nahi utha raha tha", "Kal bhej do" | Reschedule to preferred slot |
| **ADDRESS_ISSUE** | 462 | 23.1% | "Gali ka naam galat hai", "Flat number 42 not 24" | Collect corrected address + verify pincode |
| **FUTURE_DELIVERY_REQUESTED** | 270 | 13.5% | "Next week chahiye", "After 5 PM only" | Book future date within +3 days |
| **CUSTOMER_REFUSED** | 266 | 13.3% | "Order nahi kiya", "Cancel karo" | Clean RTO confirmation, no argument |
| **COD_NOT_READY** | 245 | 12.3% | "Cash nahi hai abhi", "UPI kar sakte hain" | Send prepaid payment link |

**Key insight:** 1,734 of 2,000 failures (**86.7%**) are recoverable with the right conversation at the right time. Only 266 (**13.3%**) are true refusals.

### 2.2 Language Reality (300 Sample Conversations)

| Language | Count | % | Notes |
|:---|:---:|:---:|:---|
| **English** | 94 | 31.3% | Short, direct replies |
| **Hinglish** | 88 | 29.3% | Most common in North India; mixed Roman script |
| **Hindi (Devanagari)** | 69 | 23.0% | Often from Tier-2/3 cities (UP, Bihar) |
| **Tamil** | 49 | 16.3% | Native Tamil script, not transliterated |

**Critical gap:** 613 of 2,000 customers (**30.7%**) have **no language preference on file**. The agent must detect language from the first reply and adapt—even mid-conversation.

### 2.3 Attempt Distribution (Urgency Indicator)

| Attempt Number | Count | % of 2,000 NDRs | Risk Level |
|:---|:---:|:---:|:---|
| Attempt 1 | 985 | 49.3% | Window still open |
| **Attempt 2** | **1,015** | **50.8%** | **One miss = RTO** |

**Over half the pilot set is on final warning.** Speed matters more than perfection.

---

## 3. Who Uses It (And What Each Team Needs)

| Stakeholder | What hurts today | What this pilot gives them |
|:---|:---|:---|
| **Ops & Gurugram Desk** *(Daksh & Pragati)* | Calling off spreadsheets too late; 65% of customers never reached; dealing with angry callers and repetitive reschedules. | Instant outreach in <30 min; a single screen showing live chats, full history, and one-click **Human Takeover** for tricky cases or non-responders. |
| **TMS Engineering** *(Chaitanya)* | Legacy TMS caps at `30 req/min`, drops webhooks, throws random `500`s, and a vendor's retry last quarter double-booked a courier's run. | Polite polling + webhook fallback, automatic rate limiting, pincode checks *before* address writes, and strict `Idempotency-Key` deduplication so **zero** double bookings happen. |
| **Finance** *(Soumya)* | ₹150–₹200 lost per RTO plus brand churn; need proof that automation costs **under ₹10 per rescued order**. | Every conversation tracks token cost live. Pilot evaluation runs at **₹0.0851 per rescued order** (~117× under the ₹10 ceiling). |
| **Legal & Brand Partners** *(Soumya)* | Customer phone numbers/addresses cannot leak into third-party AI logs; `STOP` must halt messages immediately; an agent once promised 10% off and the brand billed Dellivery. | Hard code-level redaction strips phone numbers, emails, and IDs before AI calls and logs; `STOP` opts out permanently; hard guards block any refund, discount, or free-shipping promise. |
| **End Customers** *(the silent user)* | Missed calls from unknown numbers; English-only messages when **31%** have no language saved on file and most reply in Hinglish, Hindi, or Tamil. | Friendly chat in the exact language they reply in—even if they switch mid-conversation. |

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
| **Cost per Rescued Shipment** | Manual call center cost | **`< ₹10.00`** | Live token spend / rescued shipments *(pilot eval: `₹0.0851`)* |
| **Double Bookings / Policy Breaches** | Happened last quarter | **`0`** | Unique `Idempotency-Key` ledger + safety guard audit log |

### 5.2 What We Measure in Week 1 (And How It Changes)

| Metric | Week 1 Focus | Why It Matters | How It Evolves |
|:---|:---|:---|:---|
| **Contact Rate** | % of NDRs where customer replies | If <40%, opening messages need work | Week 2–4: optimize per failure reason |
| **Resolution Rate** | % of conversations reaching confirmed outcome | Core success signal | Week 2–4: segment by brand, language, failure type |
| **Time to First Response** | Agent reply latency after customer message | <5 sec target; impacts trust | Week 2–4: watch for spikes during evening surge |
| **Human Takeover Rate** | % of chats escalated to Pragati's team | >30% means AI is struggling | Week 2–4: tune prompts, add fallback flows |
| **Language Detection Accuracy** | % where agent responds in customer's language | 31% have no language on file | Week 2–4: expand Tamil/Hindi prompt coverage |
| **Guardrail Trigger Rate** | How often safety blocks fire (STOP, promises, PII) | Should be low but non-zero | Week 2–4: tune thresholds, add brand-specific rules |
| **Cost per Conversation** | Live token spend | Validate ₹10 ceiling is realistic | Week 2–4: optimize prompt length, cache common flows |

**Week 1 decision gate:** If contact rate <40% or takeover rate >30%, pause rollout, fix prompts, and re-test on 50 NDRs before resuming.

---

## 6. Scope, Non-Scope & Trade-offs

### 6.1 In Scope (5-Day Build)

- All 5 NDR failure reasons across 10 pilot brands (with per-brand tone, allowed actions, and language rules).
- WhatsApp-style web chat channel supporting English, Hinglish, Hindi Devanagari, and Tamil script.
- Live TMS integration: retries/backoff, `30 req/min` rate limiting, pagination, pincode check, and idempotent write-backs.
- Ops Control Tower: live queue, filters, masked-log toggle, human takeover, 1-reminder cap, manual overrides, and audit timeline.
- Full safety controls: PII masking, instant `STOP` opt-out, no-promise guard, and false-confirmation block.

### 6.2 Explicitly Out of Scope (With Reasoning)

| Deferred Item | Why Not Now | What It Costs Us | When We Revisit |
|:---|:---|:---|:---|
| **Live Meta WhatsApp Business API** | Template approvals + business verification take 2–4 weeks | Web simulator proves UX; real WhatsApp adds credibility | Phase 2, after pilot metrics validate ROI |
| **Outbound AI voice calls** | DND compliance unclear; text recovery must prove ROI first | Non-repliers escalate to human desk (slower, costlier) | Phase 2, if text contact rate <50% |
| **Refunds, discounts, order modifications** | Brand policy strictly forbids; legal risk too high | Can't sweeten deal for on-the-fence customers | Never (unless brand partners change policy) |
| **Changing TMS rate limits / webhook reliability** | Chaitanya's team can't rewrite legacy system in 5 days | We engineer around constraints (polling fallback, idempotency) | Phase 2, if pilot proves volume justifies TMS upgrade |
| **Full 10-brand sample coverage** | Only 5 brands appear in 300-conversation pack | Unseen brands rely on generalized prompts + human takeover | Week 2–4, as real conversations accumulate |

### 6.3 Key Trade-offs We're Accepting

| Trade-off | What We Gain | What We Risk | Mitigation |
|:---|:---|:---|:---|
| **Web chat vs. real WhatsApp** | 5-day feasibility; no BSP dependency | Lower open rates vs. WhatsApp (est. 60% vs. 90%) | Make opening message hyper-relevant; measure contact rate closely |
| **AI-first vs. human-first** | Speed, scale, ₹0.0851 cost | Edge cases, brand tone mismatches | Human takeover always one click away; 1-reminder cap |
| **Generalized prompts vs. brand-specific** | Works for unseen brands | May miss brand nuances | Per-brand config (tone, allowed actions); deterministic guards in code |
| **Sync write-back vs. async queue** | Immediate confirmation to customer; no double-booking | Slower response if TMS hangs | Retry with same idempotency key; timeout → escalate to human |

---

## 7. Key Risks & Mitigations

| Risk | Owner Impacted | How We Mitigate It |
|:---|:---|:---|
| **TMS `500`s or dropped write responses cause double reschedules** | Engineering *(Chaitanya)* / Couriers | Deterministic `Idempotency-Key` stored in Postgres before every call; retries reuse the exact same key; DB short-circuits replays. |
| **Customer phone numbers or addresses leak to AI / logs** | Legal *(Soumya)* | Code-level redaction strips phones, emails, IDs, and bearer tokens *before* LLM prompts and masks `phone`/`street` inside audit events. |
| **AI hallucinates a discount or falsely claims an update succeeded** | Finance *(Soumya)* / Brands | Hard post-check filters block refund/discount phrasing and reject any "confirmed/scheduled" claim when no actual TMS write occurred. |
| **Messaging a customer after they say `STOP` (or spamming non-responders)** | Legal *(Soumya)* / Ops *(Daksh)* | `STOP` in any of the 4 languages is caught in code *before* the AI runs, triggers TMS opt-out, and locks the thread. Max 1 reminder, then human handoff. |
| **Unseen brands & novel customer slang behave differently than pilot samples** | Ops *(Pragati)* / Engineering *(Chaitanya)* | Only 5 of the 10 pilot brands appear in the 300-conversation sample pack; rules (dates, pincodes, opt-out, promises) live in code rather than brand-specific prompt examples, and Pragati's desk can take over any thread live. |
| **AI API daily quota or latency spikes during evening NDR surges** | Ops *(Daksh)* / Finance *(Soumya)* | Client-side rate pacing + retry backoff, live daily quota tracker visible in the Ops sidebar, and graceful fallback to the human queue if AI is unavailable. |

---

## 8. Assumptions & Dependencies

- **TMS sandbox behavior mirrors production** (rate limits, error patterns, pagination structure).
- **Gemini API stays within quota** (daily cap tracked; fallback to human queue if exceeded).
- **10 pilot brands approve messaging templates** (tone, language, allowed actions configured before launch).
- **No regulatory block on WhatsApp-style chat** for COD recovery in pilot states.
- **Pragati's team can handle takeover volume** if AI contact rate <50% (staffing confirmed with Daksh).

---

**Bottom line:** 86.7% of failures are recoverable, 50.8% are on final attempt, and the current process reaches only 35% of customers. This pilot proves we can flip that math in 5 days—safely, cheaply, and at scale.
