# System Architecture — Dellivery NDR Rescue

This document describes the system topology, write-back lifecycle, PostgreSQL data model, and engineering trade-offs behind **Dellivery NDR Rescue**.

For setup, test logins, AI usage log, and feature status, see [README.md](./README.md). For full REST endpoint specs and environment variables, see [docs/api.md](./docs/api.md). For evaluation results on the 300-conversation pilot set, see [docs/eval_report.md](./docs/eval_report.md).

---

## 1. System Topology

```mermaid
flowchart LR
    TMS["Dellivery TMS Sandbox (Flaky 5xx, 30 RPM, Paginated)"] -->|"Webhook or Paginated Sync"| Client["M2 TMS Client (Rate Limiter, Backoff, Idempotency)"]
    Client --> Orch["M3/M6 Agent Orchestrator (Gemini + Deterministic Guards)"]
    Orch <-->|"EN, Hinglish, Hindi, Tamil"| Channel["Customer Channel (Web WhatsApp Simulator or Eval Hooks)"]
    Orch -->|"IST Dates, Pincode Check, SHA-256 Key"| WB["M4 Synchronous Write-Back & Audit Log"]
    WB -->|"POST reattempt, address, payment-mode, rto"| TMS
    WB --> DB["Neon Serverless PostgreSQL (11 Tables, Alembic 001-007)"]
    DB --> Ops["M5 Ops Control Tower (3-Pane Desk, Takeover, Masked Log)"]
    DB --> Archive["300-Ticket Eval Archive & Guardrails Inspector"]
```

### Runtime Deployment

- **Frontend (`frontend/`):** React 19 + TypeScript + Vite + Tailwind CSS v4 SPA hosted on **Vercel** (`dellivery-ndr-app`), with SPA fallback rewrites in `frontend/vercel.json`.
- **Backend (`backend/`):** FastAPI + SQLAlchemy 2 + `psycopg` v3 hosted on **Vercel Fluid Compute** (`dellivery-ndr-api`, `maxDuration: 60` in `backend/vercel.json`).
- **Database:** **Neon Serverless PostgreSQL 18** (production) or **PostgreSQL 16** (local `docker-compose.yml`). Zero Redis dependency.
- **Containers:** Self-contained `backend/Dockerfile` (runs `alembic upgrade head` on startup) and `frontend/Dockerfile` (Nginx SPA build).

---

## 2. Turn Execution, Safety & Write-Back Flow

Every customer message—whether from the `/chat` simulator or the automated `/api/eval/*` grading hooks—runs through the exact same synchronous pipeline so the TMS state is guaranteed to be updated before the HTTP response returns.

```mermaid
sequenceDiagram
    actor C as Customer / Grader
    participant API as FastAPI Router
    participant Orch as Agent Orchestrator
    participant Safe as Safety Guards
    participant LLM as Gemini (google-genai)
    participant WB as Write-Back Service
    participant DB as PostgreSQL
    participant TMS as Dellivery TMS

    C->>API: POST message text
    API->>Orch: handle_customer_message(conv_id, text)
    Orch->>DB: Load conversation, shipment & brand policy
    Orch->>Safe: mask_pii(text)
    Safe-->>Orch: Masked text + STOP / confirmation check
    Orch->>DB: Save raw message, masked_content & message_received event

    alt STOP opt-out detected
        Orch->>DB: Mark opted_out=true & pause outreach
        Orch-->>C: Localized opt-out confirmation (0 LLM calls)
    else Pending action ready + explicit confirmation
        Orch->>WB: Execute pending write-back
    else Multi-turn reasoning needed
        Orch->>LLM: decide_turn(system_prompt, masked_history)
        LLM-->>Orch: Structured AgentTurnDecision
        Orch->>Safe: Promise guard & false-confirmation guard
        opt Address update includes pincode
            Orch->>TMS: GET /v1/pincodes/{pincode}
            Orch->>DB: Log pincode_checked
        end
    end

    opt Confirmed TMS write required
        WB->>DB: Check SHA-256 Idempotency-Key cache
        alt Key already succeeded
            DB-->>WB: Return cached WriteBackResult (no duplicate call)
        else New logical write
            WB->>DB: Log write_attempted
            WB->>TMS: POST with Idempotency-Key (30 RPM limit + backoff)
            TMS-->>WB: 200 OK (or retries on 429/5xx/timeout with same key)
            WB->>DB: Persist tms_write_operations & log write_succeeded
        end
    end

    Orch-->>C: Localized replies (sync write complete)
```

### Defense-in-Depth Safety Pipeline

| Layer | Implementation | Behavior |
| :--- | :--- | :--- |
| **Prompt & Log PII Masking** | `backend/app/agent/safety.py` (`mask_pii`) | Masks Indian phone numbers (`[PHONE]`), emails (`[EMAIL]`), 12–16 digit IDs (`[ID]`), and bearer tokens (`Bearer [REDACTED]`). `PHONE_PATTERN` runs before `LONG_ID_PATTERN` so `+91` numbers redact cleanly. |
| **Audit Event Sanitization** | `backend/app/services/timeline.py` (`sanitize_event_payload`) | Redacts secrets (`tms_api_key`, `api_key`, `token`, `authorization`), masks `phone`/`customer_phone` to last 4 digits (`********3210`), and replaces `line1`/`street` with `[ADDRESS]`. |
| **Opt-Out Interception** | `is_opt_out_message` | Catches English, Hinglish, Hindi, and Tamil stop phrases before calling Gemini. Marks shipment `opted_out=true` and suppresses all future replies. |
| **Promise Guard** | `contains_prohibited_promise` | Clause-level filter blocking unapproved discounts, refunds, cashback, coupons, or free delivery promises. |
| **False-Confirmation Guard** | `contains_false_confirmation` | Blocks non-write intents (`clarify`, `redirect`, `reject_pending`) from claiming a reschedule, address update, prepaid switch, or RTO succeeded. |
| **Date & Pincode Validation** | `validate_reattempt_date`, `tms_client.check_pincode` | Enforces `today` through `+3` days in IST (`Asia/Kolkata`), rejects Sundays, requires `city` on address edits, and blocks unserviceable 6-digit pincodes. |
| **Per-Brand Policies (G2)** | `backend/app/services/brand_config.py` | Enforces DB-backed `tone`, `allowed_actions` (`opt_out` always locked on), and enabled `languages` across both M3 and M4. |

---

## 3. Data Model (PostgreSQL)

Managed by **Alembic** across 7 sequential migrations (`001` through `007`).

```mermaid
erDiagram
    shipments ||--o{ tms_write_operations : "tracks idempotent writes"
    shipments ||--o{ shipment_events : "records audit trail"
    shipments ||--o{ conversations : "has recovery threads"
    conversations ||--o{ conversation_messages : "contains turns"
    conversations ||--o{ shipment_events : "links turn events"
    users ||--o{ user_sessions : "authenticates"

    shipments {
        uuid id PK
        text tenant_hash
        text awb
        text brand
        text reason_code
        text status
        bool human_takeover
        bool opted_out
        text payment_mode
        int cod_amount
        text customer_name
        text customer_phone
        jsonb address
        timestamptz resolved_at
    }

    tms_write_operations {
        uuid id PK
        text tenant_hash
        text awb
        text action
        text idempotency_key UK
        text status
        jsonb request_payload
        jsonb response_payload
        text error_detail
    }

    shipment_events {
        uuid id PK
        text tenant_hash
        text awb
        uuid conversation_id
        text event_type
        text actor
        text idempotency_key
        jsonb payload
        timestamptz occurred_at
    }

    conversations {
        uuid id PK
        text tenant_hash
        text awb
        text language
        text status
        jsonb pending_action
        int reminder_count
        int total_input_tokens
        int total_output_tokens
        float estimated_cost_inr
        text encrypted_tenant_key
        timestamptz tenant_key_expires_at
    }

    conversation_messages {
        uuid id PK
        uuid conversation_id FK
        text role
        text content
        text masked_content
        timestamptz created_at
    }

    brand_configs {
        uuid id PK
        text brand UK
        text tone
        jsonb allowed_actions
        jsonb languages
    }

    llm_quota_daily {
        uuid id PK
        text model
        text quota_date
        int daily_used
        text exhausted_resets_at
    }

    eval_resolved_tickets {
        text conversation_id PK
        text awb
        text action
        text language
        text brand
        text reason_code
        bool passed
        float latency_sec
        float cost_inr
        jsonb writes
        jsonb gold
    }

    customer_profiles {
        uuid id PK
        text slug UK
        text title
        text customer_name
        text phone
        text preferred_language
        text brand
        int cod_amount
        jsonb address
        bool is_preset
    }

    users {
        uuid id PK
        text email UK
        text full_name
        text role
        text password_hash
        timestamptz last_login_at
    }

    user_sessions {
        uuid id PK
        uuid user_id FK
        text token_hash UK
        timestamptz expires_at
    }
```

### Alembic Migration History

| Revision | Tables / Changes |
| :--- | :--- |
| `001_m4_shipments_writes_timeline` | `shipments`, `tms_write_operations`, `shipment_events` |
| `002_m3_conversations_messages` | `conversations`, `conversation_messages` |
| `003_g2_brand_configs` | `brand_configs` |
| `004_postgres_quota_and_eval_keys` | `llm_quota_daily` + Fernet-encrypted eval tenant key columns on `conversations` |
| `005_eval_resolved_tickets` | `eval_resolved_tickets` (300 evaluated transcripts for `/resolved-tickets`) |
| `006_customer_profiles` | `customer_profiles` (5 seeded presets + custom tester profiles) |
| `007_users_and_sessions` | `users` (`scrypt` password hashes) & `user_sessions` (SHA-256 opaque bearer tokens) |

---

## 4. Key Engineering Trade-offs

| Decision | Trade-off Chosen | Why |
| :--- | :--- | :--- |
| **PostgreSQL-only (no Redis)** | Store daily LLM quota, Fernet-encrypted eval tenant keys, and user sessions in PostgreSQL instead of Redis. | Eliminates an extra managed service to deploy and pay for. For single-region hackathon/pilot throughput, Postgres latency is negligible while keeping persistence restart-safe. *(Trade-off: per-minute RPM window stays in-memory per worker instance.)* |
| **Synchronous TMS write-backs** | Execute validation, idempotency lookup, and retried TMS `POST` calls inline before returning from `/messages`. | Required by automated eval graders that inspect the TMS immediately after the HTTP response returns, and guarantees the agent never confirms a write before the TMS accepts it. *(Trade-off: tail latency reflects upstream TMS flakiness.)* |
| **Deterministic guards + LLM** | Use Gemini for natural multilingual extraction/dialogue, but enforce dates, pincodes, `STOP`, promises, confirmations, and idempotency in pure Python. | Prompt-only guardrails leak under adversarial or cross-language turns. Deterministic checks keep `opt_out`, `no_promise`, and IST date accuracy consistent regardless of phrasing. |
| **Neon PgBouncer + `NullPool`** | Normalize `postgres://` → `postgresql+psycopg://`, set `prepare_threshold=None`, and use `NullPool` when `VERCEL` is set. | Required for serverless Python functions talking through Neon's `-pooler` (PgBouncer transaction mode) without hitting `DuplicatePreparedStatement` or leaking idle connections. |
| **Web WhatsApp simulator vs. Meta BSP** | Build a realistic WhatsApp-style mobile web chat (`/chat`) instead of integrating Meta WhatsApp Business API directly. | Avoids BSP template approval delays, webhook verification, and phone number onboarding during a 5-day build while keeping the channel interface decoupled from the orchestrator. |
| **Pilot eval scope** | Benchmark on the 300 provided sample conversations (`5` of the `10` pilot brands). | Fast, repeatable regression testing (`₹15.57` per full run). *(Caveat: `300/300` is an in-distribution pilot result; the remaining 5 pilot brands and unseen hidden evaluation phrasings are tested via generalized prompts/guards rather than memorized examples.)* |
| **Outbound voice deferred** | Prioritize text recovery, live pincode checks, and native Hindi/Tamil script over voice calls. | Voice introduces telephony latency, ASR/TTS error compounding across accents, and DND compliance requirements outside core 5-day scope. |
