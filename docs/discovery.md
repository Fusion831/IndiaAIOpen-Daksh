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

## 4. Today's Process vs. Pilot Workflow

**Today:** `Delivery fails` → `Spreadsheet export hours later` → `Manual dialing (35% reached)` → `Manual TMS entry (typos / bad pincodes)` → `31% RTO rate`.

**Pilot:**
1. **Ingest reliably:** Poll paginated TMS feed + listen to webhooks so dropped events never lose a shipment.
2. **Reach out in `<30 min`:** Send a reason-specific opener honoring the brand's tone and language.
3. **Resolve with guardrails:** Book `morning`/`afternoon`/`evening` from today to `+3` days IST (no Sundays); require house, landmark, city, and live-verified 6-digit pincode; offer prepaid links for COD issues; politely close refusals/abuse; send **1 reminder max** on non-replies, then escalate to Pragati's team.
4. **Write back once:** Require explicit customer confirmation, sync with a deterministic `Idempotency-Key`, and log every event to an append-only timeline.

---

## 5. Success Metrics (4-Week Pilot & Week 1 Plan)

### 5.1 4-Week Pilot Targets

| Metric | Baseline | 4-Week Target | Source |
|:---|:---:|:---:|:---|
| **Pilot Brand RTO Rate** | `31%` | **`< 24%`** | `rto_confirmed` / total pilot COD orders |
| **Re-attempt Success Rate** | Manual desk | **`> 70%`** | Rescheduled / fixed orders delivered next run |
| **First Contact / Resolve Time** | Hours / missed cutoff | **`< 30 min` / `< 2 hr`** | Event timestamps in Ops Console KPIs |
| **Cost per Rescued Order** | Manual call desk | **`< ₹10.00`** | Live token spend / rescues *(eval: `₹0.0851`)* |
| **Double Bookings / Policy Breaches** | Happened last quarter | **`0`** | Unique `Idempotency-Key` & guardrail logs |

### 5.2 What We Actually Measure in Week 1

Because final RTO outcomes lag by several days, Week 1 tracks **7 leading operational metrics** daily in the Ops Console:

| Metric | What We Measure | Week 1 Signal / Threshold | Weeks 2–4 Evolution |
|:---|:---|:---|:---|
| **Contact Rate** | % of NDRs receiving a customer reply | `< 40%` flags weak opening copy | Tune openers per failure reason |
| **Resolution Rate** | % of chats ending in a confirmed TMS action | Core proof of recovery before RTO cutoff | Segment by brand, language & reason |
| **Time to First Response** | Agent latency after each customer message | `< 5s` target *(builds chat trust)* | Monitor spikes during evening NDR surge |
| **Human Takeover Rate** | % of chats escalated to Pragati's team | `> 30%` means AI is struggling | Tighten prompts & add missing edge flows |
| **Language Match Accuracy** | % replied in the customer's actual language | Critical since `30.7%` lack saved preference | Expand Tamil / Hindi phrasing coverage |
| **Guardrail Trigger Rate** | Fires of `STOP`, promise, PII & confirmation blocks | Low but non-zero *(proves guards work)* | Audit triggers & tune per-brand rules |
| **Cost per Conversation** | Live Gemini token spend (`₹` via USD/INR) | Confirm headroom well below ₹10 / rescue | Trim prompt size & cache common paths |

**Week 1 Go/No-Go Gate:** If reply rate drops below **40%** or human takeover exceeds **30%**, pause rollout, fix prompts, and re-test on 50 NDRs before scaling to Weeks 2–4.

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
