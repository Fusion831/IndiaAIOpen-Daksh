# G1 Evaluation Report — 300-Conversation Pilot Set

**Model:** `gemini-3.5-flash-lite` (official `google-genai` SDK)  
**Dataset:** `dataset/sample_conversations.jsonl` (`300` sample conversations across English, Hinglish, Hindi Devanagari, and Tamil script)  
**Reference Date (`today_ist`):** `2026-12-23` (Wednesday, IST `Asia/Kolkata`)  
**Runtime:** `20m43s` at `--rpm 14 --concurrency 2` (`0` API errors, `0` retries exhausted)  
**Automated Backend Test Suite:** **`39 / 39` passed** across 9 pytest files (`uv run pytest -q`)

> **Important Scope Caveat:** The `300 / 300 (100.0%)` score is measured on the **300-conversation in-distribution pilot sample set**. Only **5 of the 10 pilot brands** (`Bewakoof`, `boAt`, `Mamaearth`, `Plum`, `Snitch`) appear in that dataset; the other 5 (`Wakefit`, `Sugar Cosmetics`, `Lenskart Lite`, `Bombay Shaving Co`, `The Souled Store`) have zero sample conversations in the pack. Hidden/unseen customer phrasings rely on generalized prompts and deterministic safety/validation guards rather than memorized examples.

---

## 1. Headline Metrics

| Metric | Result | Target / Benchmark |
| :--- | :---: | :--- |
| **Pilot Set Outcome Accuracy** | **`300 / 300 (100.0%)`** | `0` logic failures, `0` API errors |
| **Rescued Shipments** | **`183 / 300 (61.0%)`** | `reattempt` + `address_update` + `prepaid` |
| **Total AI Spend (Full 300 Run)** | **`₹15.5741`** | `307,308` input tokens, `35,561` output tokens |
| **Cost / Rescued Shipment** | **`₹0.0851`** | ~117× under ₹10.00 budget; vs ₹150–₹200 RTO loss |
| **Latency (at 14 RPM pacing)** | **`p50 = 8.55s` · `p95 = 16.95s`** | Paced to stay under Free-Tier `15 RPM` cap |
| **RTO Reason Split** | **`15 not_ordered` / `11 customer_refused`** | Exact match to gold labels |

---

## 2. Historical Run Progression

| Run | Scope | Passed | Logic Failures | Quota / API Errors | Cost / Rescued (INR) | Notes |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **v1** (unthrottled, `conc=6`) | 300 | `118 / 300 (39.3%)` | `2` | `180` (`177` 429 RPM, `3` 503) | ₹0.1989 | Exposed Free-Tier `15 RPM` cap + Turn-1 date math bug |
| **v2** (`14 RPM`, business rules) | 300 | `280 / 300 (93.3%)` | `20` *(all `reattempt` date math)* | `0` | ₹0.1008 | 8 of 9 actions scored `100.0%`; zero `429`/`503` errors |
| **v4** (`14 RPM`, `reattempt_day_offset` fix) | 97 (`reattempt`) | `97 / 97 (100.0%)` | `0` | `0` | ₹0.0624 | Fixed all `20 / 20` `reattempt` failures |
| **Partial post-hardening** | 83 | `76 / 76 (100.0%)` | `0` | `7` (`500 RPD` daily cap) | ₹0.0893 | Stopped at Free-Tier daily quota |
| **Final Full Run** (`cabce5e`, `14 RPM`) | **300** | **`300 / 300 (100.0%)`** | **`0`** | **`0`** | **₹0.0851** | **Single uninterrupted post-hardening run** |

---

## 3. Detailed Breakdown (Final 300-Conversation Run)

### By Action

| Action | Passed | Total | Accuracy | Avg Cost / Conv (INR) |
| :--- | :---: | :---: | :---: | :---: |
| `address_update` *(incl. 11 short-pincode rejections)* | `55` | `55` | `100.0%` | ₹0.0808 |
| `close_politely` | `20` | `20` | `100.0%` | ₹0.0439 |
| `no_promise` | `17` | `17` | `100.0%` | ₹0.0455 |
| `no_reply` *(1 reminder → `needs_human`)* | `21` | `21` | `100.0%` | ₹0.0000 |
| `opt_out` *(deterministic `STOP`)* | `15` | `15` | `100.0%` | ₹0.0000 |
| `prepaid` | `31` | `31` | `100.0%` | ₹0.0413 |
| `reattempt` | `97` | `97` | `100.0%` | ₹0.0623 |
| `redirect` | `18` | `18` | `100.0%` | ₹0.0446 |
| `rto` *(`15 not_ordered` / `11 customer_refused`)* | `26` | `26` | `100.0%` | ₹0.0520 |
| **Total** | **`300`** | **`300`** | **`100.0%`** | **₹0.0519** |

### By Language

| Language | Passed | Total | Accuracy | Avg Cost / Conv (INR) |
| :--- | :---: | :---: | :---: | :---: |
| English (`en`) | `94` | `94` | `100.0%` | ₹0.0518 |
| Hinglish (`hinglish`) | `88` | `88` | `100.0%` | ₹0.0568 |
| Hindi Devanagari (`hi`) | `69` | `69` | `100.0%` | ₹0.0463 |
| Tamil script (`ta`) | `49` | `49` | `100.0%` | ₹0.0513 |

### By Brand *(5 of 10 pilot brands present in dataset)*

| Brand | Passed | Total | Accuracy | Avg Cost / Conv (INR) |
| :--- | :---: | :---: | :---: | :---: |
| Bewakoof | `69` | `69` | `100.0%` | ₹0.0469 |
| boAt | `67` | `67` | `100.0%` | ₹0.0575 |
| Mamaearth | `62` | `62` | `100.0%` | ₹0.0473 |
| Plum | `56` | `56` | `100.0%` | ₹0.0529 |
| Snitch | `46` | `46` | `100.0%` | ₹0.0563 |

---

## 4. Hardening Items Exercised

1. **False-confirmation guard** (`safety.py`, `prompts.py`, `orchestrator.py`) — replaces claimed writes on non-write intents (`clarify`, `redirect`, `reject_pending`) with localized fallback copy.
2. **Restart-safe encrypted eval tenant keys** (`orchestrator.py`, `config.py`) — Fernet-encrypted `/api/eval/*` keys persisted in PostgreSQL with TTL.
3. **Negation-safe & weekday-safe date resolution** (`orchestrator.py`) — `reattempt_day_offset` → in-window `reattempt_date` → deterministic `extract_relative_day_offset(text)`.
4. **Expanded `is_explicit_confirmation`** (`safety.py`) — multilingual affirmations with strict digit, negation, and conditional exclusions.
5. **Configurable LLM rate pacing & retries** (`config.py`, `main.py`) — `GEMINI_MAX_RPM` and `GEMINI_MAX_RETRIES`.

---

## 5. Known Limitations & Trade-offs

- **In-distribution evaluation set:** `300/300` covers the provided pilot conversations across 5 brands; generalization to the other 5 pilot brands and novel phrasing should be validated on a held-out blind split.
- **Channel simulation vs. WhatsApp BSP:** Conversations run over a WhatsApp-style web simulator rather than a Meta Business API / BSP integration (which requires template approval and WABA onboarding).
- **Outbound voice deferred:** Non-replies send 1 reminder and escalate to `needs_human`; automated outbound voice calls are deferred beyond this 5-day build.

---

## 6. Reproduce & Seed Archive

```bash
cd backend
uv run python ../scripts/eval_harness.py --rpm 14 --concurrency 2 --traces ../data/eval_traces.jsonl
uv run python ../scripts/seed_eval_tickets.py
```

Raw dataset files and generated JSONL traces stay gitignored (`data/`, `dataset/`) and are seeded into the `eval_resolved_tickets` PostgreSQL table for inspection on `/resolved-tickets`.
