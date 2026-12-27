# API, Environment & Testing Reference

Complete REST endpoint index, environment variable dictionary, and verification commands for **Dellivery NDR Rescue**.

See [README.md](../README.md) for quickstart and live URLs, [ARCHITECTURE.md](../ARCHITECTURE.md) for system design, and [eval_report.md](./eval_report.md) for the 300-conversation evaluation report.

---

## 1. Automated Evaluation Hooks

Active when `ENABLE_EVAL_HOOKS=true` (enabled on the production backend). Every TMS write-back finishes synchronously before the HTTP response returns.

### Start Conversation — `POST /api/eval/conversations`

```bash
curl -X POST https://dellivery-ndr-api.vercel.app/api/eval/conversations \
  -H "Content-Type: application/json" \
  -d '{"awb": "DLVSXXXXXXXX", "tms_api_key": "<your-tms-key>"}'
```

Response (`200 OK`):

```json
{"conversation_id": "<uuid>", "messages": [{"text": "..."}]}
```

### Deliver Customer Turn — `POST /api/eval/conversations/{conversation_id}/messages`

```bash
curl -X POST https://dellivery-ndr-api.vercel.app/api/eval/conversations/<conversation_id>/messages \
  -H "Content-Type: application/json" \
  -d '{"text": "Kal evening bhej do"}'
```

Response (`200 OK`):

```json
{"messages": [{"text": "..."}]}
```

---

## 2. Complete Endpoint Index

| Group | Method & Path | Purpose |
| :--- | :--- | :--- |
| **Health** | `GET /health` | Database connectivity & environment status |
| **Eval Hooks** | `POST /api/eval/conversations` | Start NDR conversation for `{"awb", "tms_api_key"}` |
| | `POST /api/eval/conversations/{id}/messages` | Deliver customer turn and return replies after sync TMS write-back |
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
| | `GET /api/shipments/{awb}/timeline` | Per-shipment chronological timeline |
| | `POST /api/ops/safety/preview` | Live PII masking, `STOP`, promise guard & language detector |
| | `GET /api/ops/llm-quota` · `PUT /api/ops/llm-quota` | Read or calibrate PostgreSQL-backed daily LLM quota |
| **Brand Policies** | `GET /api/ops/brands` | List all brand policies (tone, allowed actions, languages) |
| | `PUT /api/ops/brands/{brand}` | Create or update a brand policy |
| **Customer Portal** | `GET /api/customer/pincodes` | Verified serviceable & sample unserviceable pincodes |
| | `GET /api/customer/pincodes/{pincode}` | Live TMS pincode serviceability lookup |
| | `GET / POST /api/customer/profiles` | List preset/custom profiles or create a custom profile |
| | `PUT / DELETE /api/customer/profiles/{profile_id}` | Edit profile details (or delete non-preset custom profiles) |
| | `POST /api/customer/conversations/start` | Create synthetic NDR & start portal chat |
| | `GET /api/customer/conversations/{awb}` | Fetch active conversation state & messages |
| | `PATCH /api/customer/conversations/{awb}/details` | Update name, phone, and address mid-chat (live TMS pincode check, required city, masked `profile_updated` event) |
| | `POST /api/customer/conversations/{awb}/messages` | Send customer message in active portal chat |
| | `POST /api/customer/conversations/{awb}/reminder` | Trigger reminder on active portal chat |
| **Auth** | `POST /api/auth/register` · `POST /api/auth/login` | Account creation & login (`scrypt` + SHA-256 opaque bearer tokens) |
| | `GET /api/auth/me` · `POST /api/auth/logout` | Verify or revoke active session token |
| **Webhooks** | `POST /api/webhooks/tms` | Ingest pushed TMS NDR webhook events |

---

## 3. Environment Variables (`.env.example`)

Copy `.env.example` to `.env` before running locally. No TMS URLs, model names, or secrets are hardcoded in application source.

| Variable | Default / Example | Description |
| :--- | :--- | :--- |
| `APP_ENV` | `development` | Environment label returned by `GET /health` |
| `LOG_LEVEL` | `INFO` | Python logging level |
| `ENABLE_EVAL_HOOKS` | `false` | Set `true` to expose `/api/eval/*` grading endpoints |
| `APP_SECRET_KEY` | *(secret)* | Secret used to derive the Fernet key encrypting eval tenant keys in PostgreSQL |
| `EVAL_KEY_TTL_SECONDS` | `86400` | Expiry TTL (seconds) for encrypted eval tenant keys |
| `API_BASE_URL` | `http://localhost:8000` | Backend base URL |
| `FRONTEND_URL` | `http://localhost:5173` | Frontend origin fallback |
| `CORS_ORIGINS` | `http://localhost:5173` | Comma-separated or JSON array of allowed CORS origins |
| `VITE_API_BASE_URL` | `http://localhost:8000` | Backend base URL baked into Vite frontend at build time |
| `TMS_BASE_URL` | *(required)* | Dellivery TMS sandbox base URL |
| `TMS_API_KEY` | *(secret)* | Default tenant API key from `POST /v1/sandbox/tenants` |
| `DATABASE_URL` | `postgresql+psycopg://postgres:postgres@localhost:5432/dellivery` | PostgreSQL URL (Neon pooled `-pooler` URL in production) |
| `DATABASE_URL_UNPOOLED` | *(optional)* | Unpooled Neon URL used by Alembic migrations |
| `DIRECT_DATABASE_URL` | *(optional)* | Alternate direct unpooled URL preferred by Alembic |
| `GEMINI_API_KEY` | *(secret)* | Google GenAI API key |
| `GEMINI_MODEL` | *(required)* | Gemini model identifier (e.g. `gemini-3.5-flash-lite`) |
| `GEMINI_MAX_RPM` | `0` | Client-side LLM request pacing (`0` disables) |
| `GEMINI_MAX_RETRIES` | `5` | Max retries for retryable Gemini errors |
| `GEMINI_DAILY_LIMIT` | `500` | Tracked daily LLM request quota limit (stored in PostgreSQL) |
| `GEMINI_RPM_LIMIT` | `15` | Tracked per-minute RPM limit shown in Ops Console |
| `GEMINI_QUOTA_TIMEZONE` | `America/Los_Angeles` | Reset timezone for daily quota tracking |
| `USD_TO_INR` | `86.0` | Conversion rate for token cost estimates in ₹ |
| `LOG_MASKED_TEXT` | `true` | Enable PII masking filter on application logs |

---

## 4. Testing & Smoke Scripts

```bash
# Backend lint & full pytest suite (9 test files)
cd backend
uv run ruff check .
uv run pytest -v

# Frontend lint & production build
cd frontend
npm run lint
npm run build

# Live smoke checks (requires valid TMS_API_KEY / GEMINI_API_KEY)
cd backend
uv run python ../scripts/smoke_tms.py
uv run python ../scripts/test_m3_live.py
```
