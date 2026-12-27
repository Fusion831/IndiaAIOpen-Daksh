# Dellivery NDR Rescue

AI-powered multilingual Non-Delivery Report (NDR) recovery platform for D2C cash-on-delivery (COD) orders. Ingests failed deliveries from Dellivery's TMS, resolves them over a WhatsApp-style chat in **English, Hinglish, Hindi (हिन्दी), and Tamil (தமிழ்)** with deterministic guardrails, writes outcomes back synchronously and idempotently, and provides a 3-pane Ops Control Tower.

---

## AI Usage Log

| Area | AI Tool / Model Used | How It Was Used & Verified |
| :--- | :--- | :--- |
| **Engineering & Refactoring** | **Antigravity** (Gemini coding agent) | Scaffolded FastAPI/React architecture, wrote TMS retry/idempotency client, Alembic migrations, 4-language UI dictionary, and pytest suites. All changes reviewed, tested (`39/39` pytest, `ruff`, `eslint`, `tsc -b`, `vite build`), and manually approved before push. |
| **Runtime Agent LLM** | **`gemini-3.5-flash-lite`** (`google-genai` SDK) | Powers structured turn classification and multilingual replies at runtime. All mutations, IST dates, pincode checks, `STOP` opt-outs, promise guards, and PII masking are enforced deterministically in Python—never trusted solely to prompts. |
| **Design & Verification** | Chrome DevTools MCP + `DESIGN.md` | Ran live screenshot audits across all 4 UI languages, 10 end-to-end customer chat variations, unserviceable pincode blocking, and Ops PII-masking checks on the deployed Vercel production URLs. |
| **Human Ownership** | Author | Problem scoping, `M1` discovery note (`docs/discovery.md`, authored separately), architectural trade-offs, secret/env management, Neon/Vercel provisioning, and final production sign-off. |

---

## Live Access & Test Logins

| Resource | URL / Credentials |
| :--- | :--- |
| **Web App (Frontend)** | [https://dellivery-ndr-app.vercel.app](https://dellivery-ndr-app.vercel.app) |
| **API Health Check** | [https://dellivery-ndr-api.vercel.app/health](https://dellivery-ndr-api.vercel.app/health) |
| **Interactive Setup & Eval Playground** | [https://dellivery-ndr-app.vercel.app/setup](https://dellivery-ndr-app.vercel.app/setup) |
| **Demo Operator Login** | `judge@dellivery.in` / `Dellivery2026!` *(one-click sign-in on `/login`, or create your own account)* |

Key routes: `/` (Overview) · `/ops` (3-pane Control Tower) · `/chat` (WhatsApp simulator + live profile/address edit) · `/resolved-tickets` (300 evaluated chats) · `/guardrails` (Live PII masking inspector) · `/brands` (Per-brand policies) · `/audit` (Global append-only event log).

---

## Feature Status

| Area | Requirement | Status | Key Code |
| :--- | :--- | :---: | :--- |
| **M1** | Discovery note (`docs/discovery.md`, max 2 pages) | Pending *(separate)* | `docs/discovery.md` |
| **M2** | TMS client: 30 RPM limit, backoff/retry, pagination, idempotency | Done | `backend/app/tms/` |
| **M3** | Multilingual agent: slots, address, prepaid, RTO, 1 reminder, de-escalation | Done | `backend/app/agent/` |
| **M4** | Sync idempotent write-back & append-only `shipment_events` timeline | Done | `backend/app/services/` |
| **M5** | Ops Console: filters, chat, masked log toggle, takeover, KPIs | Done | `ControlTowerPage.tsx` |
| **M6** | Safety: PII masking, `STOP` opt-out, promise & false-confirmation guards | Done | `safety.py`, `timeline.py` |
| **G1** | 300-conversation eval harness & ₹ cost per rescued shipment | Done | `scripts/eval_harness.py` |
| **G2** | Per-brand policy config (tone, allowed actions, languages) | Done | `brand_config.py` |
| **Bonus** | Live 6-digit TMS pincode serviceability check | Done | `customer.py`, `writeback.py` |
| **Bonus** | Native Hindi Devanagari & Tamil script (+ full 4-language UI switcher) | Done | `prompts.py`, `i18n.ts` |
| **Bonus** | Outbound voice calls for non-replies | Deferred | Escalates to `needs_human` |

---

## Eval Highlights & Verification

| Metric | Result |
| :--- | :--- |
| **Pilot Set Outcome Accuracy** | **`300 / 300 (100.0%)` on the 300-conversation pilot set** (`0` logic failures, `0` API errors) |
| **Cost / Rescued Order** | **`₹0.0851`** (`183` rescued, `₹15.57` total vs ₹150–₹200 RTO loss) |
| **Backend Automated Tests** | **`39 / 39` passed** across 9 pytest files (`ruff` clean) |
| **Frontend Checks** | `eslint`, `tsc -b`, and `vite build` pass with zero errors |

> **Known Limitations / Trade-offs:**
> - **In-distribution pilot set:** `300/300` covers the provided 300 sample conversations, which span **5 of the 10 pilot brands** (`5` brands have zero sample conversations in the pack); unseen phrasings rely on generalized prompts and deterministic Python guards.
> - **Channel & voice scope:** Uses a WhatsApp-style web simulator rather than Meta WhatsApp BSP integration (template approval/onboarding), and outbound voice calling is deferred (non-replies send 1 reminder and escalate to ops).

Deep dives: **[ARCHITECTURE.md](./ARCHITECTURE.md)** (topology, sequence flow, 11-table ERD, trade-offs) · **[docs/eval_report.md](./docs/eval_report.md)** (progression & full action/language/brand tables) · **[docs/api.md](./docs/api.md)** (all REST endpoints, env vars & test commands).

---

## Automated Evaluation Hooks

Enabled on production (`ENABLE_EVAL_HOOKS=true`). TMS write-backs complete synchronously before responses return.

```bash
# 1. Start conversation
curl -X POST https://dellivery-ndr-api.vercel.app/api/eval/conversations \
  -H "Content-Type: application/json" \
  -d '{"awb": "DLVSXXXXXXXX", "tms_api_key": "<your-tms-key>"}'

# 2. Send customer turn
curl -X POST https://dellivery-ndr-api.vercel.app/api/eval/conversations/<conversation_id>/messages \
  -H "Content-Type: application/json" \
  -d '{"text": "Kal evening bhej do"}'
```

---

## Quickstart & `.env.example`

Copy [`.env.example`](./.env.example) to `.env` and fill in `TMS_BASE_URL`, `TMS_API_KEY`, `GEMINI_API_KEY`, `GEMINI_MODEL`, and `DATABASE_URL` (see full variable list in [docs/api.md](./docs/api.md#3-environment-variables-envexample)). No URLs, model names, or secrets are hardcoded.

### Local with Docker

```bash
cp .env.example .env
docker compose up -d
docker build -t dellivery-backend ./backend && docker run --env-file .env -p 8000:8000 dellivery-backend
docker build --build-arg VITE_API_BASE_URL=http://localhost:8000 -t dellivery-frontend ./frontend && docker run -p 5173:80 dellivery-frontend
```

### Local without Docker *(Python 3.12+, `uv`, Node 20+, Postgres)*

```bash
cd backend && uv sync && uv run alembic upgrade head && uv run fastapi dev app/main.py
cd frontend && npm install && npm run dev
```

### Cloud Production (Neon + Vercel)

- **Database:** Create a Neon project; set pooled URL (`-pooler`) as `DATABASE_URL`, direct URL as `DIRECT_DATABASE_URL`, then run `uv run alembic upgrade head` and `uv run python ../scripts/seed_eval_tickets.py`.
- **Backend (`backend/` root):** Deploy to Vercel with `ENABLE_EVAL_HOOKS=true`, `APP_SECRET_KEY`, `DATABASE_URL`, `TMS_*`, `GEMINI_*`, and `CORS_ORIGINS`.
- **Frontend (`frontend/` root):** Deploy to Vercel with `VITE_API_BASE_URL` pointing to the backend URL.

### Tests

```bash
cd backend && uv run ruff check . && uv run pytest -q
cd frontend && npm run lint && npm run build
```

---

## Problem Statement & Operational Flow

Dellivery ships for **2,000 D2C brands**. Roughly **18% of COD orders fail on the first delivery attempt** (`CUSTOMER_NOT_REACHABLE`, `ADDRESS_ISSUE`, `COD_NOT_READY`, `FUTURE_DELIVERY_REQUESTED`, or `CUSTOMER_REFUSED`), and each failure that turns into a Return-to-Origin (RTO) costs the brand **₹150–₹200**. Calling customers manually does not scale.

```mermaid
flowchart LR
    TMS["Dellivery TMS Sandbox (Flaky 5xx, 30 RPM, Paginated)"] -->|"Webhook / Poll"| Client["TMS Client (Rate Limiter, Backoff, Idempotency)"]
    Client --> Orch["Agent Orchestrator (Gemini + Safety Guardrails)"]
    Orch <-->|"EN, Hinglish, Hindi, Tamil"| Chat["Customer Channel (WhatsApp Simulator / Eval Hooks)"]
    Orch -->|"IST Dates, Pincode Check, SHA-256 Key"| WB["Sync Write-Back & Audit Log"]
    WB -->|"POST reattempt / address / payment-mode / rto"| TMS
    WB --> DB["Neon Serverless PostgreSQL (11 Tables)"]
    DB --> Ops["Ops Control Tower (3-Pane Desk, Takeover, 300 Evals)"]
```

### 6-Stage End-to-End Flow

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

## Reliability, Safety & Engineering Highlights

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

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Backend** | Python 3.12+, FastAPI, `uv`, SQLAlchemy 2, `psycopg` v3, Alembic, `httpx`, `cryptography` (Fernet), `pydantic-settings` |
| **Database** | PostgreSQL 16 (local Docker) / Neon Serverless PostgreSQL 18 (production) |
| **AI / LLM** | Google GenAI SDK (`google-genai`), structured JSON output, configurable model via `GEMINI_MODEL` |
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, `lucide-react`, React Router |
| **Testing & Lint** | `pytest`, `pytest-asyncio`, `respx`, `ruff`, `eslint`, `tsc` |
| **Deployment** | Vercel (Fluid Compute backend + Vite SPA frontend), Docker + Nginx images |

---

## Detailed Repository Structure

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
│   ├── tests/                      # 9 pytest suites (39 passing tests)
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
├── docs/
│   ├── api.md                      # Complete REST endpoint index, env vars & test commands
│   └── eval_report.md              # Detailed G1 progression, action/language/brand breakdowns & limitations
├── ARCHITECTURE.md                 # System diagrams, sequence flow, 11-table ERD & trade-offs
├── DESIGN.md                       # Light-mode industrial ops design specification
├── docker-compose.yml              # Local PostgreSQL 16 service
└── .env.example                    # Environment variable template (zero secrets)
```
