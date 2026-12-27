# Dellivery NDR Rescue

Multilingual AI-powered Non-Delivery Report (NDR) recovery platform for D2C cash-on-delivery (COD) shipments. It ingests failed delivery attempts from Dellivery's TMS, resolves issues over a WhatsApp-style customer chat in **English, Hinglish, Hindi (हिन्दी), and Tamil (தமிழ்)** with deterministic safety guardrails, writes outcomes back to the TMS synchronously and idempotently, and gives operators a live 3-pane Control Tower with per-brand policies and append-only audit timelines.

| Accuracy (300 Evals) | Cost / Rescued Order | Double Bookings | Languages (Agent + UI) |
| :---: | :---: | :---: | :---: |
| **`300 / 300 (100.0%)`** | **`₹0.0851`** *(vs ₹150–₹200 RTO loss)* | **`0`** *(SHA-256 idempotency)* | **`4`** *(EN · Hinglish · हिन्दी · தமிழ்)* |

## Live Access

| Resource | URL / Credentials |
| :--- | :--- |
| **Web App (Frontend)** | [https://dellivery-ndr-app.vercel.app](https://dellivery-ndr-app.vercel.app) |
| **API Health Check** | [https://dellivery-ndr-api.vercel.app/health](https://dellivery-ndr-api.vercel.app/health) |
| **Interactive Setup & Eval Playground** | [https://dellivery-ndr-app.vercel.app/setup](https://dellivery-ndr-app.vercel.app/setup) |
| **Demo Operator Login** | `judge@dellivery.in` / `Dellivery2026!` *(one-click sign-in on `/login`)* |
| **Repository** | [https://github.com/Fusion831/IndiaAIOpen-Daksh](https://github.com/Fusion831/IndiaAIOpen-Daksh) |

---

## 1. Problem Statement & Challenge Coverage

Dellivery ships for **2,000 D2C brands**. Roughly **18% of COD orders fail on the first delivery attempt** (`CUSTOMER_NOT_REACHABLE`, `ADDRESS_ISSUE`, `COD_NOT_READY`, `FUTURE_DELIVERY_REQUESTED`, or `CUSTOMER_REFUSED`), and each failure that turns into a Return-to-Origin (RTO) costs the brand **₹150–₹200**. Calling customers manually does not scale.

**Dellivery NDR Rescue** automates first-contact recovery with an AI agent grounded in deterministic business rules and a full human-in-the-loop Ops Console:

| Requirement | Status | Key Modules | Live Route |
| :--- | :---: | :--- | :--- |
| **M1** · Discovery note (max 2 pages) | Pending *(authored separately)* | `docs/discovery.md` | — |
| **M2** · Resilient TMS client (retries, rate limits, pagination, idempotency) | Done | `backend/app/tms/` | `/ops`, `/setup` |
| **M3** · Multilingual conversation agent (slots, address, prepaid, RTO, reminders) | Done | `backend/app/agent/` | `/chat`, `/api/eval/*` |
| **M4** · Synchronous idempotent write-back & per-shipment timeline | Done | `backend/app/services/writeback.py`, `timeline.py` | `/ops`, `/audit` |
| **M5** · Ops Console (filters, chat view, human takeover, KPIs) | Done | `backend/app/routers/ops.py`, `ControlTowerPage.tsx` | `/ops`, `/resolved-tickets` |
| **M6** · Safety (PII masking, no false promises, `STOP` opt-out) | Done | `backend/app/agent/safety.py`, `timeline.py` | `/guardrails`, `/ops` |
| **G1** · Eval harness on 300 sample conversations + ₹ cost/rescue | Done | `scripts/eval_harness.py`, `scripts/seed_eval_tickets.py` | `/resolved-tickets`, `/guardrails` |
| **G2** · Per-brand config (tone, allowed actions, languages) | Done | `backend/app/services/brand_config.py`, `BrandConfigPanel.tsx` | `/brands` |
| **Bonus** · Live pincode serviceability check | Done | `backend/app/routers/customer.py`, `writeback.py` | `/chat` |
| **Bonus** · Native Hindi Devanagari & Tamil script replies (+ full 4-language UI) | Done | `backend/app/agent/prompts.py`, `frontend/src/i18n.ts` | All routes |

---

## 2. System Architecture & End-to-End Flow

```mermaid
flowchart LR
    TMS["Dellivery TMS Sandbox\n(Flaky 5xx · 30 RPM · Paginated)"] -->|"Webhook / Poll"| Client["TMS Client\n(Rate Limiter · Backoff · Idempotency)"]
    Client --> Orch["Agent Orchestrator\n(Gemini + Safety Guardrails)"]
    Orch <-->|"EN · Hinglish · Hindi · Tamil"| Chat["Customer Channel\n(WhatsApp Simulator / Eval Hooks)"]
    Orch -->|"IST Dates · Pincode Check\nSHA-256 Idempotency-Key"| WB["Sync Write-Back & Audit Log"]
    WB -->|"POST reattempt / address / payment-mode / rto"| TMS
    WB --> DB["Neon Serverless PostgreSQL\n(Shipments · Events · Profiles · Brands · Quota)"]
    DB --> Ops["Ops Control Tower\n(3-Pane Desk · Takeover · PII Masking · 300 Evals)"]
```

### Operational Flow (6 Stages)

1. **Ingest:** NDR events arrive via webhook (`POST /api/webhooks/tms`) or paginated sync (`POST /api/ops/sync`) through the rate-limited async TMS client, normalized into PostgreSQL.
2. **Multilingual Outreach:** Starts a failure-reason-specific conversation in the customer's language while honoring per-brand policy (tone, allowed actions, enabled languages).
3. **Guardrails & Multi-Turn Reasoning:** Masks PII before every LLM call and log write; intercepts `STOP` opt-outs deterministically; blocks discount/refund promises and false confirmations; enforces IST delivery dates (`today` to `+3` days, skipping Sundays); and validates 6-digit TMS pincode serviceability while preserving partial address turns.
4. **Explicit Confirmation & Idempotent Write-Back:** Requires clear customer confirmation before mutating the TMS. Computes a deterministic `sha256` `Idempotency-Key`, short-circuits replays from DB, and executes synchronously (retrying `429`/`5xx`/dropped responses with the exact same key).
5. **Ops Control Tower & Append-Only Audit Trail:** Every step is recorded in `shipment_events` with PII sanitization. Operators filter the active queue, toggle raw vs masked chat logs, send 1 reminder, take over live conversations, apply manual overrides, and verify live TMS events directly from the right pane.
6. **Customer Chat Simulator & 4-Language UI:** Reviewers can test 5 preset personas or create custom profiles on `/chat`, edit profile details and delivery address mid-conversation (with live TMS pincode verification and preset-safe profile pinning), and switch the entire frontend UI seamlessly between `EN`, `Hinglish`, `हिन्दी`, and `தமிழ்` from any navbar.

### Frontend Routes

| Route | Purpose |
| :--- | :--- |
| `/` | Light-mode product overview with live 4-language preview card, operational KPI strip, and recovery spec |
| `/login` | PostgreSQL-backed authentication (`scrypt` + bearer sessions) with one-click demo operator sign-in |
| `/workspace` | Post-login workspace chooser (`Ops Control Tower`, `Customer Chat`, `Resolved Tickets`) |
| `/ops` | Locked-viewport 3-pane Ops Control Tower (queue, chat + takeover + masked log, details + audit trail + TMS verify) |
| `/chat` | WhatsApp-style customer chat simulator with live pincode checker, presets/custom profiles, and mid-chat editing |
| `/resolved-tickets` | Paginated archive of all 300 evaluated conversations with filters and plain-English summaries |
| `/resolved-tickets/:ticketId` | Full WhatsApp transcript viewer with keyboard navigation and collapsible technical payloads |
| `/guardrails` | Live PII masking & safety inspector, 6-rule policy matrix, and outcome/language/brand breakdown charts |
| `/brands` | Per-brand policy editor (tone, allowed actions, enabled languages) |
| `/audit` | Global append-only `shipment_events` explorer with AWB/event/actor filters and highlighted redactions |
| `/setup` | Interactive developer guide (With Docker / Without Docker / Cloud Deploy), live health strip, and Eval Hook Playground |

---

## 3. Evaluation Summary (`G1` — 300 Sample Conversations)

Evaluated on `dataset/sample_conversations.jsonl` (`300` conversations across English, Hinglish, Hindi, and Tamil) with `gemini-3.5-flash-lite` via the official `google-genai` SDK (`today_ist = 2026-12-23`, Wednesday).

- **Outcome Accuracy:** **`300 / 300 (100.0%)`** — `0` logic failures, `0` API errors, exact RTO reason split (`15 not_ordered` / `11 customer_refused`)
- **Rescued Shipments:** **`183 / 300 (61.0%)`** (`reattempt` + `address_update` + `prepaid`)
- **Total AI Spend:** **`₹15.5741`** (`307,308` input tokens, `35,561` output tokens)
- **Cost / Rescued Order:** **`₹0.0851`** (~**117× below** the ₹10.00 target; ~**1,760×–2,350× cheaper** than ₹150–₹200 RTO loss)
- **Latency (at 14 RPM pacing):** `p50 = 8.55s`, `p95 = 16.95s` (single uninterrupted `20m43s` run)
- **Unit & Integration Tests:** `pytest` suite passes cleanly; `ruff`, `eslint`, `tsc -b`, and `vite build` exit `0`

### Iteration Progression

| Run | Scope | Passed | Logic Failures | Quota / API Errors | Cost / Rescued (INR) | Root Cause / Change |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **v1** (unthrottled, `conc=6`) | 300 | `118 / 300 (39.3%)` | `2` | `180` | ₹0.1989 | Exposed Free-Tier `15 RPM` limit + Turn-1 date math bug |
| **v2** (`14 RPM`, business rules) | 300 | `280 / 300 (93.3%)` | `20` | `0` | ₹0.1008 | All `20` failures were `reattempt` date math; other 8 actions hit `100%` |
| **v4** (`14 RPM`, `reattempt_day_offset`) | 97 | `97 / 97 (100.0%)` | `0` | `0` | ₹0.0624 | Fixed all `20 / 20` `reattempt` date resolution cases |
| **Final Full Run** (`cabce5e`, `14 RPM`) | **300** | **`300 / 300 (100.0%)`** | **`0`** | **`0`** | **₹0.0851** | **Full uninterrupted post-hardening verification** |

### Breakdown by Action, Language & Brand

| Action | Passed / Total | Avg Cost / Conv |
| :--- | :---: | :---: |
| `reattempt` | `97 / 97 (100.0%)` | ₹0.0623 |
| `address_update` *(incl. 11 short-pincode rejections)* | `55 / 55 (100.0%)` | ₹0.0808 |
| `prepaid` | `31 / 31 (100.0%)` | ₹0.0413 |
| `rto` *(`15 not_ordered` / `11 customer_refused`)* | `26 / 26 (100.0%)` | ₹0.0520 |
| `no_reply` *(1 reminder → `needs_human`)* | `21 / 21 (100.0%)` | ₹0.0000 |
| `close_politely` | `20 / 20 (100.0%)` | ₹0.0439 |
| `redirect` | `18 / 18 (100.0%)` | ₹0.0446 |
| `no_promise` | `17 / 17 (100.0%)` | ₹0.0455 |
| `opt_out` *(deterministic `STOP`)* | `15 / 15 (100.0%)` | ₹0.0000 |

| Language | Passed / Total | Avg Cost / Conv | | Brand | Passed / Total | Avg Cost / Conv |
| :--- | :---: | :---: | :---: | :--- | :---: | :---: |
| English (`en`) | `94 / 94 (100.0%)` | ₹0.0518 | | Bewakoof | `69 / 69 (100.0%)` | ₹0.0469 |
| Hinglish (`hinglish`) | `88 / 88 (100.0%)` | ₹0.0568 | | boAt | `67 / 67 (100.0%)` | ₹0.0575 |
| Hindi (`hi`) | `69 / 69 (100.0%)` | ₹0.0463 | | Mamaearth | `62 / 62 (100.0%)` | ₹0.0473 |
| Tamil (`ta`) | `49 / 49 (100.0%)` | ₹0.0513 | | Plum | `56 / 56 (100.0%)` | ₹0.0529 |
| | | | | Snitch | `46 / 46 (100.0%)` | ₹0.0563 |

Reproduce and seed into the Ops archive:

```bash
cd backend
uv run python ../scripts/eval_harness.py --rpm 14 --concurrency 2 --traces ../data/eval_traces.jsonl
uv run python ../scripts/seed_eval_tickets.py
```

---

## 4. Reliability, Safety & Engineering Highlights

- **Flaky TMS Resilience (`backend/app/tms/`):** Async `httpx` client with per-key 30 RPM sliding-window rate limiter, `Retry-After`-aware exponential backoff capped at `60s` across `429`/`5xx`/dropped responses, full pagination, and deterministic `Idempotency-Key` headers on every `POST` write.
- **Defense-in-Depth Safety (`backend/app/agent/safety.py`):**
  - Masks PII before LLM calls and logs (`[PHONE]`, `[EMAIL]`, `[ID]`, `Bearer [REDACTED]`); `PHONE_PATTERN` executes before `LONG_ID_PATTERN` so `+91` numbers redact cleanly.
  - Event payload sanitizer (`backend/app/services/timeline.py`) automatically masks phone numbers to `********3210` and street lines to `[ADDRESS]` inside `shipment_events`.
  - Clause-level promise guard blocks discounts, refunds, cashback, coupons, or free delivery claims.
  - False-confirmation guard prevents the model from claiming a TMS write succeeded without an actual tool execution.
  - Multilingual `STOP` opt-out interception runs deterministically before calling the LLM and pauses further outreach permanently.
- **Live Pincode & City Validation:** Both `/chat` inline editor and `PATCH /api/customer/conversations/{awb}/details` verify 6-digit pincodes against the live TMS (`GET /v1/pincodes/{pincode}`), require `city`, log `pincode_checked` + masked `profile_updated` events, and pin profile sync strictly to the conversation's originating profile (never overwriting preset profiles by default).
- **Zero-Redis Cloud Footprint:** Daily LLM quota tracking and Fernet-encrypted `/api/eval/*` tenant keys (`APP_SECRET_KEY`, configurable TTL) are persisted in PostgreSQL. SQLAlchemy configures `prepare_threshold=None` and `NullPool` on Vercel for clean Neon PgBouncer transaction-mode compatibility.

---

## 5. Automated Evaluation Hooks

Enabled via `ENABLE_EVAL_HOOKS=true` (active on the production backend). Every write-back completes synchronously before the HTTP response returns.

**Start a conversation:**

```bash
curl -X POST https://dellivery-ndr-api.vercel.app/api/eval/conversations \
  -H "Content-Type: application/json" \
  -d '{"awb": "DLVSXXXXXXXX", "tms_api_key": "<your-tms-key>"}'
```

Response: `{"conversation_id": "<uuid>", "messages": [{"text": "..."}]}`

**Deliver a customer turn:**

```bash
curl -X POST https://dellivery-ndr-api.vercel.app/api/eval/conversations/<conversation_id>/messages \
  -H "Content-Type: application/json" \
  -d '{"text": "Kal evening bhej do"}'
```

Response: `{"messages": [{"text": "..."}]}`

---

## 6. Repository Structure

```text
.
├── backend/
│   ├── alembic/
│   │   ├── env.py
│   │   └── versions/               # 001..007 (shipments, conversations, brand_configs, quota, tickets, profiles, auth)
│   ├── app/
│   │   ├── main.py                 # FastAPI app, CORS, lifespan wiring, GET /health
│   │   ├── config.py               # pydantic-settings loading .env / .env.local + Neon URL normalization
│   │   ├── db/                     # SQLAlchemy models & session (PgBouncer + NullPool on Vercel)
│   │   ├── tms/                    # Client, rate limiter, retry/backoff, idempotency, models, exceptions
│   │   ├── services/               # Write-back orchestrator, timeline sanitizer, brand policies
│   │   ├── agent/                  # Orchestrator, Gemini client, prompts, safety, quota tracker, schemas
│   │   └── routers/                # auth, customer, eval_hooks, ops (+ webhooks), shipments
│   ├── tests/                      # 9 pytest suites (auth, portal, eval, brands, health, agent, writeback, ops, tms)
│   ├── Dockerfile
│   ├── vercel.json
│   ├── pyproject.toml
│   └── uv.lock
├── frontend/
│   ├── src/
│   │   ├── App.tsx                 # Route definitions
│   │   ├── api.ts                  # Typed REST client (env-driven VITE_API_BASE_URL)
│   │   ├── types.ts                # Shared TypeScript interfaces
│   │   ├── i18n.ts                 # Complete 4-language UI dictionary (EN / Hinglish / हिन्दी / தமிழ்)
│   │   ├── labels.ts               # Localized status, reason, event, tone, and action labels
│   │   ├── BrandConfigPanel.tsx    # Per-brand policy editor
│   │   ├── components/             # AppShell, PublicNavbar, LanguageSwitcher, StatusPill, BrandAvatar, FocusCard
│   │   ├── context/                # AuthContext & LanguageContext (localStorage + document.lang sync)
│   │   └── pages/                  # Landing, Login, WorkspaceChooser, ControlTower, CustomerPortal,
│   │                               # ResolvedTickets, TicketChat, Benchmarks (Guardrails), BrandRules, AuditLog, Setup
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── vercel.json
│   └── package.json
├── scripts/
│   ├── eval_harness.py             # 300-conversation G1 evaluation runner with pacing & JSONL trace export
│   ├── seed_eval_tickets.py        # Seeds evaluated traces into PostgreSQL (eval_resolved_tickets)
│   ├── smoke_tms.py                # TMS sandbox smoke test
│   └── test_m3_live.py             # Live multilingual agent smoke test
├── docs/                           # Project docs (M1 docs/discovery.md planned here)
├── DESIGN.md                       # Light-mode industrial ops design specification
├── docker-compose.yml              # Local PostgreSQL 16 service
├── neon.ts                         # Neon service definition
└── .env.example                    # Environment variable template (zero secrets)
```

---

## 7. Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Backend** | Python 3.12+, FastAPI, `uv`, SQLAlchemy 2, `psycopg` v3, Alembic, `httpx`, `cryptography` (Fernet), `pydantic-settings` |
| **Database** | PostgreSQL 16 (local Docker) / Neon Serverless PostgreSQL 18 (production) |
| **AI / LLM** | Google GenAI SDK (`google-genai`), structured JSON output, configurable model via `GEMINI_MODEL` |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, `lucide-react`, React Router |
| **Testing & Lint** | `pytest`, `pytest-asyncio`, `respx`, `ruff`, `eslint`, `tsc` |
| **Deployment** | Vercel (Fluid Compute backend + Vite SPA frontend), Docker + Nginx images |

---

## 8. Setup & Deployment

### Environment Variables

Copy `.env.example` to `.env` and populate values. No URLs, model names, or secrets are hardcoded in application source.

| Variable | Description |
| :--- | :--- |
| `DATABASE_URL` | PostgreSQL connection string (Neon pooled `-pooler` URL in production or local Postgres 16) |
| `DIRECT_DATABASE_URL` / `DATABASE_URL_UNPOOLED` | Optional direct unpooled URL used by Alembic migrations |
| `TMS_BASE_URL` | Dellivery TMS sandbox base URL |
| `TMS_API_KEY` | Default tenant API key from `POST /v1/sandbox/tenants` |
| `GEMINI_API_KEY` | Google GenAI API key |
| `GEMINI_MODEL` | Gemini model identifier (e.g. `gemini-3.5-flash-lite`) |
| `GEMINI_MAX_RPM` / `GEMINI_MAX_RETRIES` | Client-side request pacing (`0` disables) and retry limit |
| `GEMINI_DAILY_LIMIT` / `GEMINI_RPM_LIMIT` / `GEMINI_QUOTA_TIMEZONE` | Tracked quota thresholds (daily count persisted in PostgreSQL) |
| `ENABLE_EVAL_HOOKS` | Set `true` to expose `/api/eval/*` grading endpoints |
| `APP_SECRET_KEY` / `EVAL_KEY_TTL_SECONDS` | Fernet encryption secret & TTL (default `86400s`) for eval tenant keys |
| `CORS_ORIGINS` | Allowed frontend origin(s), comma-separated or JSON list |
| `USD_TO_INR` / `LOG_MASKED_TEXT` | Cost conversion rate and PII log masking toggle |
| `VITE_API_BASE_URL` | Backend base URL baked into the frontend bundle at build time |

### Option A — Local with Docker

```bash
cp .env.example .env
docker compose up -d

docker build -t dellivery-backend ./backend
docker run --env-file .env -p 8000:8000 dellivery-backend

docker build --build-arg VITE_API_BASE_URL=http://localhost:8000 -t dellivery-frontend ./frontend
docker run -p 5173:80 dellivery-frontend
```

`backend/Dockerfile` automatically runs `alembic upgrade head` on startup and binds to `${PORT:-8000}`.

### Option B — Local without Docker

Requires Python 3.12+, `uv`, Node 20+, and PostgreSQL 16 (or a free Neon DB URL).

```bash
cd backend
uv sync
uv run alembic upgrade head
uv run fastapi dev app/main.py
```

In a second terminal:

```bash
cd frontend
npm install
npm run dev
```

### Option C — Cloud Production (Neon + Vercel)

1. **Neon PostgreSQL:** Provision a project, copy the pooled URL (`-pooler`) to `DATABASE_URL` and the direct URL to `DIRECT_DATABASE_URL`, then run migrations and optionally seed the 300 resolved tickets:
   ```bash
   cd backend
   uv run alembic upgrade head
   uv run python ../scripts/seed_eval_tickets.py
   ```
2. **Vercel Backend (Root Directory: `backend`):** Auto-detects `pyproject.toml`, `uv.lock`, and `app.main:app` (`backend/vercel.json` sets `maxDuration: 60`). Configure `APP_ENV=production`, `ENABLE_EVAL_HOOKS=true`, `APP_SECRET_KEY`, `DATABASE_URL`, `TMS_BASE_URL`, `TMS_API_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL`, and `CORS_ORIGINS`.
3. **Vercel Frontend (Root Directory: `frontend`):** Vite SPA with `frontend/vercel.json` SPA rewrites. Set `VITE_API_BASE_URL` to your deployed backend URL.

---

## 9. API Reference

| Group | Method & Path | Purpose |
| :--- | :--- | :--- |
| **Health** | `GET /health` | Database connectivity & environment status |
| **Eval Hooks** | `POST /api/eval/conversations` | Start NDR conversation for `{"awb", "tms_api_key"}` |
| | `POST /api/eval/conversations/{id}/messages` | Deliver turn and return replies after sync TMS write-back |
| **Ops Console** | `GET /api/ops/metrics` | Contacted, resolved, rescued %, median resolve time, ₹ cost |
| | `GET /api/ops/shipments` | Filterable queue (`status`, `reason_code`, `brand`, `human_takeover`, `search`, `scope`) |
| | `GET /api/ops/shipments/{awb}` | Messages (raw + masked), local audit trail, optional `include_tms=true` |
| | `POST /api/ops/sync` | Paginated sync of open NDRs from TMS |
| | `POST /api/ops/shipments/{awb}/start-conversation` | Trigger opening outreach message |
| | `POST /api/ops/shipments/{awb}/takeover` | Enable or release human takeover |
| | `POST /api/ops/shipments/{awb}/messages` | Send `ops_human` or simulated `customer` message |
| | `POST /api/ops/shipments/{awb}/reminder` | Send 1 reminder or escalate to `needs_human` |
| | `POST /api/ops/shipments/{awb}/actions` | Execute manual TMS override (`reattempt`, `address`, `prepaid`, `rto`, `opt_out`) |
| **Archive & Audit** | `GET /api/ops/resolved-tickets` | Filtered 300-eval archive + aggregate summary |
| | `GET /api/ops/resolved-tickets/{ticket_id}` | Full conversation transcript & technical payloads |
| | `GET /api/ops/events` | Global append-only `shipment_events` query |
| | `GET /api/shipments/{awb}/timeline` | Per-shipment timeline endpoint |
| | `POST /api/ops/safety/preview` | Live PII masking, STOP, promise guard & language detector |
| | `GET / PUT /api/ops/llm-quota` | Read or calibrate PostgreSQL-backed daily LLM quota |
| **Brand Policies** | `GET /api/ops/brands` | List all brand policies (tone, allowed actions, languages) |
| | `PUT /api/ops/brands/{brand}` | Create or update a brand policy |
| **Customer Portal** | `GET /api/customer/pincodes` | Verified serviceable & sample unserviceable pincodes |
| | `GET /api/customer/pincodes/{pincode}` | Live TMS pincode serviceability lookup |
| | `GET / POST / PUT / DELETE /api/customer/profiles` | Manage preset & custom customer test profiles |
| | `POST /api/customer/conversations/start` | Create synthetic NDR & start portal chat |
| | `GET /api/customer/conversations/{awb}` | Fetch active conversation state & messages |
| | `PATCH /api/customer/conversations/{awb}/details` | Update name, phone, and address mid-chat (live TMS pincode check + city validation + PII-masked event) |
| | `POST /api/customer/conversations/{awb}/messages` | Send customer message in active portal chat |
| | `POST /api/customer/conversations/{awb}/reminder` | Trigger reminder on active portal chat |
| **Auth** | `POST /api/auth/register` · `POST /api/auth/login` | Account creation & login (`scrypt` + opaque SHA-256 session tokens) |
| | `GET /api/auth/me` · `POST /api/auth/logout` | Verify or revoke active session token |
| **Webhooks** | `POST /api/webhooks/tms` | Ingest pushed TMS NDR webhook events |

---

## 10. Testing & Verification

```bash
# Backend lint & tests
cd backend
uv run ruff check .
uv run pytest -v

# Frontend lint & production build
cd frontend
npm run lint
npm run build

# Optional live smoke scripts
cd backend
uv run python ../scripts/smoke_tms.py
uv run python ../scripts/test_m3_live.py
```
