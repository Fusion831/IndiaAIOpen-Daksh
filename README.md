# Dellivery NDR Recovery

AI-powered Non-Delivery Report (NDR) recovery platform for D2C cash-on-delivery shipments. It ingests NDR events from Dellivery's TMS, runs multilingual customer recovery conversations (English, Hinglish, Hindi Devanagari, and Tamil script) with strict safety guardrails, writes outcomes back to the TMS idempotently, and provides a live Ops Console with per-brand configuration and append-only audit timelines.

## Architecture

```text
TMS (webhook POST /webhooks/tms or sync POST /api/ops/sync)
  -> M2 TMS Client (rate limiting, retries/backoff, pagination, idempotency keys)
  -> M3/M6 Multilingual Agent & Safety Guardrails (PII masking, opt-out, no false promises)
  -> M4 Synchronous Idempotent Write-Back & Append-Only Shipment Timeline
  -> M5 React Ops Console & G2 Per-Brand Policy Configuration
```

## Repository Layout

```text
.
├── backend/
│   ├── alembic/             # Database migrations
│   ├── app/
│   │   ├── main.py          # FastAPI app, CORS, lifespan wiring, GET /health
│   │   ├── config.py        # pydantic-settings loading .env
│   │   ├── db/              # SQLAlchemy models & session management
│   │   ├── tms/             # M2 TMS client, rate limiter, retry, idempotency
│   │   ├── services/        # M4 write-back, timeline, G2 brand config
│   │   ├── agent/           # M3/M6 orchestrator, LLM client, prompts, safety, schemas
│   │   └── routers/         # Ops API, webhooks, shipment timeline, eval hooks
│   ├── tests/               # Unit & integration tests (pytest)
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── pyproject.toml
│   └── uv.lock
├── frontend/
│   ├── src/                 # React + TypeScript + Vite + Tailwind CSS v4 Ops Console
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── nginx.conf
│   ├── package.json
│   └── package-lock.json
├── docs/                    # Project documentation (M1 discovery note pending)
├── scripts/
│   ├── smoke_tms.py         # TMS sandbox smoke test
│   ├── test_m3_live.py      # Live agent smoke test
│   └── eval_harness.py      # G1 300-conversation evaluation harness
├── docker-compose.yml       # Local PostgreSQL 16
└── .env.example
```

## Implemented Capabilities

- **M2 — TMS Integration:** Async `httpx` client with per-key rate limiting (30 req/min), retry/backoff on `429`/`5xx`/dropped responses, pagination, and deterministic `Idempotency-Key` headers on all POST writes.
- **M3 & M6 — Multilingual Agent & Safety:** Handles failure-reason-specific openers, English/Hinglish/Hindi/Tamil replies, IST delivery date resolution (today to `+3` days, skipping Sundays), partial address preservation with pincode serviceability check, one reminder for non-replies, polite closure on refusal/abuse, PII masking in prompts/logs, `"STOP"` opt-out interception, no refund/discount promises, false-confirmation guard, and Fernet-encrypted PostgreSQL persistence for eval tenant keys and daily LLM quota tracking.
- **M4 — Write-Back & Timeline:** Deterministic validation, DB-persisted idempotency short-circuiting, synchronous TMS write-back, and append-only `shipment_events` audit log.
- **M5 — Ops Console:** Live shipment list with filters, metrics (contacted, resolved, rescued %, time to resolve), conversation view, simulated customer replies, human takeover, reminders, and manual action overrides.
- **G2 — Per-Brand Configuration:** Database-backed brand policies (tone, allowed actions, languages) enforced across M3/M4 and editable from the Ops Console.
- **G1 — Evaluation Harness:** Verified `300/300 (100.0%)` in a single post-hardening run across English, Hinglish, Hindi, and Tamil (`0` failures, `183` rescued, `₹15.57` total, `₹0.0851` per rescued shipment, `p50=8.55s`, `p95=16.95s` at 14 RPM).

## Environment Variables

Copy `.env.example` to `.env` and fill in your values. No TMS URLs, model names, or secrets are hardcoded in application source.

Key variables:
- `ENABLE_EVAL_HOOKS` — enables `/api/eval/*` automated evaluation hooks (`true` on eval deployments).
- `APP_SECRET_KEY` — secret used to derive the Fernet key for encrypting eval tenant keys stored in PostgreSQL.
- `EVAL_KEY_TTL_SECONDS` — TTL for encrypted eval tenant keys in PostgreSQL (default `86400`).
- `TMS_BASE_URL` / `TMS_API_KEY` — TMS sandbox base URL and default tenant API key.
- `DATABASE_URL` — PostgreSQL connection string.
- `GEMINI_API_KEY` / `GEMINI_MODEL` — Google GenAI SDK credentials and model identifier.
- `GEMINI_MAX_RPM` / `GEMINI_MAX_RETRIES` — client-side rate pacing (`0` disables) and retry count.
- `GEMINI_DAILY_LIMIT` / `GEMINI_RPM_LIMIT` / `GEMINI_QUOTA_TIMEZONE` — tracked LLM quota limits (daily counter persisted in PostgreSQL, RPM window in memory).
- `VITE_API_BASE_URL` — backend base URL consumed by the frontend at build time.
- `LOG_MASKED_TEXT` / `USD_TO_INR` — PII log masking toggle and cost conversion rate.

## Local Development

### 1. Infrastructure (PostgreSQL 16)

```bash
docker compose up -d
docker compose ps
```

### 2. Backend

```bash
cd backend
uv sync
uv run alembic upgrade head
uv run pytest
uv run ruff check .
uv run fastapi dev app/main.py
```

Health check: `GET http://localhost:8000/health`

### 3. Frontend

```bash
cd frontend
npm install
npm run lint
npm run build
npm run dev
```

## Deploy on Neon + Vercel

### 1. Database (Neon PostgreSQL)

Create a Neon project and copy both connection strings:
- **Pooled URL** (ends with `-pooler`) -> `DATABASE_URL` (used by the FastAPI backend; `postgres://` and `postgresql://` are automatically normalized to `postgresql+psycopg://` with `prepare_threshold=None` for PgBouncer compatibility).
- **Direct URL** (optional, unpooled) -> `DIRECT_DATABASE_URL` (used by Alembic migrations).

Run migrations and seed the resolved evaluation tickets once from your machine:

```bash
cd backend
$env:DATABASE_URL="<neon-pooled-url>"
$env:DIRECT_DATABASE_URL="<neon-direct-url>"
uv run alembic upgrade head
uv run python ../scripts/seed_eval_tickets.py
```

### 2. Backend (Vercel Project — Root Directory: `backend`)

Vercel auto-detects `pyproject.toml`, `uv.lock`, and `app/main.py` (`[tool.vercel] entrypoint = "app.main:app"`, with `backend/vercel.json` setting `maxDuration: 60`).

Required environment variables on the backend Vercel project:
- `APP_ENV=production`
- `ENABLE_EVAL_HOOKS=true` (for automated evaluation)
- `APP_SECRET_KEY` (strong random secret for encrypting eval tenant keys)
- `DATABASE_URL` (Neon pooled URL)
- `TMS_BASE_URL` and `TMS_API_KEY`
- `GEMINI_API_KEY` and `GEMINI_MODEL`
- `CORS_ORIGINS` (your deployed frontend URL, comma-separated if multiple)

### 3. Frontend (Vercel Project — Root Directory: `frontend`)

Vite SPA with `frontend/vercel.json` handling client-side route rewrites (`/(.*) -> /index.html`).

Required environment variable on the frontend Vercel project:
- `VITE_API_BASE_URL` (your deployed backend Vercel URL)

## Docker Build & Run

### Backend Image

Runs `alembic upgrade head` automatically on startup and binds to `${PORT:-8000}`.

```bash
docker build -t dellivery-backend ./backend
docker run --env-file .env -p 8000:8000 dellivery-backend
```

### Frontend Image

Builds the Vite bundle with `VITE_API_BASE_URL` and serves the SPA via Nginx on `${PORT}` (default `80`).

```bash
docker build --build-arg VITE_API_BASE_URL=http://localhost:8000 -t dellivery-frontend ./frontend
docker run -p 8080:80 dellivery-frontend
```

## API Endpoints

- **Health:** `GET /health`
- **Timeline:** `GET /api/shipments/{awb}/timeline`
- **Ops Console:**
  - `GET /api/ops/metrics`
  - `GET /api/ops/shipments`
  - `GET /api/ops/shipments/{awb}`
  - `POST /api/ops/sync`
  - `POST /api/ops/shipments/{awb}/start-conversation`
  - `POST /api/ops/shipments/{awb}/takeover`
  - `POST /api/ops/shipments/{awb}/messages`
  - `POST /api/ops/shipments/{awb}/reminder`
  - `POST /api/ops/shipments/{awb}/actions`
- **Brand Config (G2):**
  - `GET /api/ops/brands`
  - `PUT /api/ops/brands/{brand}`
- **Webhooks:** `POST /webhooks/tms`
- **Eval Hooks** (when `ENABLE_EVAL_HOOKS=true`):
  - `POST /api/eval/conversations` (`{"awb", "tms_api_key"}`)
  - `POST /api/eval/conversations/{id}/messages` (`{"text"}`)

## Evaluation Harness

Run the G1 evaluation harness against the sample conversations (supports pacing and JSONL trace export):

```bash
cd backend
uv run python ../scripts/eval_harness.py --rpm 14 --concurrency 2 --traces ../data/eval_traces.jsonl
```
