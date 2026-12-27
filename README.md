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

## Project Layout

```text
├── backend/              # FastAPI API, M2 TMS client, M3/M6 agent, M4 write-back, Alembic (001..007), 9 pytest files
├── frontend/             # React 19 + Vite + Tailwind v4 SPA (Ops Console, Chat Simulator, 4-language i18n)
├── scripts/              # eval_harness.py, seed_eval_tickets.py, smoke_tms.py, test_m3_live.py
├── docs/                 # api.md, eval_report.md (M1 discovery.md pending)
├── ARCHITECTURE.md       # System diagrams, sequence flow, 11-table ERD & trade-offs
├── DESIGN.md             # Light-mode industrial ops design specification
├── docker-compose.yml    # Local PostgreSQL 16 service
└── .env.example          # Environment variable template (zero secrets)
```
