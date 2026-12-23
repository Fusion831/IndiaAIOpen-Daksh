# Dellivery NDR Recovery

Initial scaffolding for the Dellivery NDR recovery service (FastAPI backend, React + TypeScript + Vite + Tailwind CSS v4 frontend, PostgreSQL 16, and Redis 7).

## Repository Layout

```text
.
├── backend/
│   ├── app/
│   │   ├── main.py         # FastAPI app with CORS & GET /health
│   │   ├── config.py       # pydantic-settings loading .env
│   │   ├── db/             # SQLAlchemy engine & session dependency
│   │   ├── tms/            # Placeholder for M2 TMS client
│   │   ├── services/       # Placeholder for M4 write-back & timeline
│   │   ├── agent/          # Placeholder for M3/M6 orchestrator & safety
│   │   └── routers/        # Placeholder for eval hooks, webhooks, ops API
│   ├── tests/
│   │   └── test_health.py
│   └── pyproject.toml
├── frontend/               # React + TypeScript + Vite + Tailwind CSS v4
├── docs/                   # Project documentation
├── scripts/                # Smoke tests & eval harness scripts
├── docker-compose.yml      # PostgreSQL 16 + Redis 7
├── .env.example
└── README.md
```

## Setup

### 1. Environment Variables

Copy `.env.example` to `.env` (already created locally for development) and populate `TMS_API_KEY` and `GEMINI_API_KEY` as needed.

### 2. Infrastructure (PostgreSQL 16 + Redis 7)

```bash
docker compose up -d
docker compose ps
```

### 3. Backend (Python + `uv` + FastAPI)

```bash
cd backend
uv sync
uv run pytest
uv run ruff check .
uv run fastapi dev app/main.py
```

Health endpoint: `GET http://localhost:8000/health`

### 4. Frontend (React + TypeScript + Vite + Tailwind CSS v4)

```bash
cd frontend
npm install
npm run dev
```

Production build check:

```bash
cd frontend
npm run build
```
