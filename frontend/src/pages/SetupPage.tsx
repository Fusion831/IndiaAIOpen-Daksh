import { useEffect, useState } from 'react'
import { CheckCircle2, Copy, ExternalLink, GitBranch, Play, XCircle } from 'lucide-react'
import {
  API_BASE_URL,
  evalSendMessage,
  evalStartConversation,
  fetchCustomerProfiles,
  fetchHealth,
  fetchLlmQuota,
  fetchPincodeCatalog,
  fetchResolvedTickets,
} from '../api'
import PublicNavbar from '../components/PublicNavbar'

const GITHUB_URL = 'https://github.com/Fusion831/IndiaAIOpen-Daksh'
const FORK_URL = 'https://github.com/Fusion831/IndiaAIOpen-Daksh/fork'
const NEON_CONSOLE_URL = 'https://console.neon.tech/app/projects'
const VERCEL_BACKEND_DEPLOY_URL =
  'https://vercel.com/new/clone?repository-url=https://github.com/Fusion831/IndiaAIOpen-Daksh&root-directory=backend&project-name=dellivery-ndr-api'
const VERCEL_FRONTEND_DEPLOY_URL =
  'https://vercel.com/new/clone?repository-url=https://github.com/Fusion831/IndiaAIOpen-Daksh&root-directory=frontend&project-name=dellivery-ndr-app'

type SetupTab = 'docker' | 'local' | 'cloud'

interface LiveCheck {
  label: string
  ok: boolean | null
  detail: string
}

const ENV_VARS = [
  ['DATABASE_URL', 'PostgreSQL connection string (Neon pooled or local)'],
  ['DATABASE_URL_UNPOOLED', 'Optional unpooled URL for Alembic migrations'],
  ['TMS_BASE_URL', 'Transport API sandbox base URL'],
  ['TMS_API_KEY', 'Tenant API key from POST /v1/sandbox/tenants'],
  ['GEMINI_API_KEY', 'Google GenAI API key'],
  ['GEMINI_MODEL', 'Gemini model identifier'],
  ['ENABLE_EVAL_HOOKS', 'Set true to expose /api/eval/* grading endpoints'],
  ['CORS_ORIGINS', 'Allowed frontend origin(s)'],
  ['VITE_API_BASE_URL', 'Backend base URL baked into frontend at build time'],
] as const

export default function SetupPage() {
  const [setupTab, setSetupTab] = useState<SetupTab>('docker')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [checks, setChecks] = useState<LiveCheck[]>([
    { label: 'Database', ok: null, detail: 'Checking...' },
    { label: 'Ticket Archive', ok: null, detail: 'Checking...' },
    { label: 'Test Profiles', ok: null, detail: 'Checking...' },
    { label: 'Pincodes', ok: null, detail: 'Checking...' },
    { label: 'Daily Quota', ok: null, detail: 'Checking...' },
  ])

  const [evalAwb, setEvalAwb] = useState('')
  const [evalKey, setEvalKey] = useState('')
  const [evalConvId, setEvalConvId] = useState('')
  const [evalMessage, setEvalMessage] = useState('Kal evening bhej do')
  const [evalOutput, setEvalOutput] = useState<{ status: string; ms: number; body: string } | null>(
    null,
  )
  const [evalBusy, setEvalBusy] = useState(false)

  useEffect(() => {
    void Promise.all([
      fetchHealth().catch(() => null),
      fetchResolvedTickets().catch(() => null),
      fetchCustomerProfiles().catch(() => null),
      fetchPincodeCatalog().catch(() => null),
      fetchLlmQuota().catch(() => null),
    ]).then(([health, rt, profs, pins, quota]) => {
      setChecks([
        {
          label: 'Database',
          ok: health?.services.database === 'ok',
          detail:
            health?.services.database === 'ok' ? `Online (${health.environment})` : 'Unreachable',
        },
        {
          label: 'Ticket Archive',
          ok: (rt?.summary.total ?? 0) >= 300,
          detail: rt ? `${rt.summary.total} tickets` : 'Unavailable',
        },
        {
          label: 'Test Profiles',
          ok: (profs?.filter((p) => p.is_preset).length ?? 0) >= 5,
          detail: profs ? `${profs.length} profiles` : 'Unavailable',
        },
        {
          label: 'Pincodes',
          ok: (pins?.serviceable.length ?? 0) > 0,
          detail: pins ? `${pins.serviceable.length} serviceable` : 'Unavailable',
        },
        {
          label: 'Daily Quota',
          ok: quota !== null,
          detail: quota ? `${quota.daily_used}/${quota.daily_limit} used` : 'Unavailable',
        },
      ])
    })
  }, [])

  const copyCode = (id: string, text: string) => {
    void navigator.clipboard?.writeText(text)
    setCopiedId(id)
    window.setTimeout(() => setCopiedId(null), 1500)
  }

  const runEvalStart = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!evalAwb.trim() || !evalKey.trim()) return
    setEvalBusy(true)
    const t0 = performance.now()
    try {
      const res = await evalStartConversation(evalAwb.trim(), evalKey.trim())
      setEvalConvId(res.conversation_id)
      setEvalOutput({
        status: '200 OK',
        ms: Math.round(performance.now() - t0),
        body: JSON.stringify(res, null, 2),
      })
    } catch (err) {
      setEvalOutput({
        status: 'ERROR',
        ms: Math.round(performance.now() - t0),
        body: err instanceof Error ? err.message : 'Request failed',
      })
    } finally {
      setEvalBusy(false)
    }
  }

  const runEvalMessage = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!evalConvId.trim() || !evalMessage.trim()) return
    setEvalBusy(true)
    const t0 = performance.now()
    try {
      const res = await evalSendMessage(evalConvId.trim(), evalMessage.trim())
      setEvalOutput({
        status: '200 OK',
        ms: Math.round(performance.now() - t0),
        body: JSON.stringify(res, null, 2),
      })
    } catch (err) {
      setEvalOutput({
        status: 'ERROR',
        ms: Math.round(performance.now() - t0),
        body: err instanceof Error ? err.message : 'Request failed',
      })
    } finally {
      setEvalBusy(false)
    }
  }

  const cloneCmd = `git clone https://github.com/<your-username>/IndiaAIOpen-Daksh.git\ncd IndiaAIOpen-Daksh\ncp .env.example .env`
  const dockerDbCmd = `# 1. Start PostgreSQL 16 via docker-compose.yml\ndocker compose up -d\n\n# 2. Build & run the backend image (auto-runs alembic upgrade head)\ndocker build -t dellivery-backend ./backend\ndocker run --env-file .env -p 8000:8000 dellivery-backend\n\n# 3. Build & run the frontend Nginx image\ndocker build --build-arg VITE_API_BASE_URL=http://localhost:8000 -t dellivery-frontend ./frontend\ndocker run -p 5173:80 dellivery-frontend`
  const localNoDockerCmd = `# 1. Install backend dependencies & run migrations (needs Python 3.12+ and uv)\ncd backend\nuv sync\nuv run alembic upgrade head\nuv run fastapi dev app/main.py\n\n# 2. In a second terminal, start the frontend (needs Node 20+)\ncd frontend\nnpm install\nnpm run dev`
  const seedCmd = `cd backend\nuv run python ../scripts/seed_eval_tickets.py`

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#111113]">
      <PublicNavbar />

      <main className="mx-auto max-w-[1280px] space-y-6 px-5 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono-code text-[11px] font-semibold tracking-[0.08em] text-[#1D4ED8] uppercase">
              Developer Documentation
            </p>
            <h1 className="font-display mt-1 text-[28px] font-bold tracking-[-0.025em] text-[#111113]">
              Fork, Run Locally, or Deploy
            </h1>
            <p className="mt-1 max-w-2xl text-[14px] text-[#52525B]">
              Choose between running with Docker, running directly with Python and Node, or
              deploying to the cloud with Neon and Vercel.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={FORK_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#1D4ED8] px-3.5 text-[12px] font-semibold text-white transition hover:bg-[#1E40AF]"
            >
              <GitBranch className="h-3.5 w-3.5" />
              Fork Repository
            </a>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E5E5E0] bg-white px-3.5 text-[12px] font-medium text-[#111113] transition hover:bg-[#F2F2EE]"
            >
              View on GitHub
              <ExternalLink className="h-3 w-3 text-[#71717A]" />
            </a>
          </div>
        </div>

        <div className="overflow-hidden rounded-lg border border-[#E5E5E0] bg-white">
          <div className="grid grid-cols-2 divide-y divide-[#E5E5E0] sm:grid-cols-5 sm:divide-x sm:divide-y-0">
            {checks.map((item) => (
              <div key={item.label} className="px-4 py-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#52525B]">{item.label}</span>
                  {item.ok === true ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#067647]" />
                  ) : item.ok === false ? (
                    <XCircle className="h-3.5 w-3.5 text-[#B42318]" />
                  ) : (
                    <span className="h-2 w-2 rounded-full bg-[#A1A1AA]" />
                  )}
                </div>
                <p className="font-mono-code mt-1 text-[11px] text-[#111113]">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          <div className="space-y-5 lg:col-span-7">
            <section className="rounded-lg border border-[#E5E5E0] bg-white p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-[16px] font-bold text-[#111113]">
                  1. Fork & Prerequisites
                </h2>
                <button
                  type="button"
                  onClick={() => copyCode('clone', cloneCmd)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-2 py-1 text-[11px] font-medium text-[#111113]"
                >
                  <Copy className="h-3 w-3" />
                  {copiedId === 'clone' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="mt-1.5 text-[13px] text-[#52525B]">
                Start by forking{' '}
                <code className="font-mono-code rounded bg-[#F2F2EE] px-1.5 py-0.5 text-[11px] text-[#111113]">
                  Fusion831/IndiaAIOpen-Daksh
                </code>{' '}
                on GitHub, cloning your fork, and copying{' '}
                <code className="font-mono-code rounded bg-[#F2F2EE] px-1.5 py-0.5 text-[11px] text-[#111113]">
                  .env.example
                </code>{' '}
                to{' '}
                <code className="font-mono-code rounded bg-[#F2F2EE] px-1.5 py-0.5 text-[11px] text-[#111113]">
                  .env
                </code>
                .
              </p>
              <pre className="font-mono-code mt-3 overflow-x-auto rounded-md border border-[#E5E5E0] bg-[#F7F7F5] p-3 text-[12px] text-[#111113]">
                {cloneCmd}
              </pre>
              <div className="mt-3 grid gap-2 text-[12px] text-[#52525B] sm:grid-cols-2">
                <div className="rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-3 py-2">
                  <strong className="text-[#111113]">With Docker:</strong> Git + Docker Desktop
                </div>
                <div className="rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-3 py-2">
                  <strong className="text-[#111113]">Without Docker:</strong> Python 3.12,{' '}
                  <code className="font-mono-code text-[11px] text-[#111113]">uv</code>, Node 20+,
                  Postgres
                </div>
              </div>
            </section>

            <section className="rounded-lg border border-[#E5E5E0] bg-white p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-[16px] font-bold text-[#111113]">
                  2. Choose Your Setup Method
                </h2>
                <div
                  role="tablist"
                  aria-label="Setup method"
                  className="inline-flex rounded-md border border-[#E5E5E0] bg-[#F2F2EE] p-0.5 text-[12px]"
                >
                  {(
                    [
                      ['docker', 'With Docker'],
                      ['local', 'Without Docker'],
                      ['cloud', 'Cloud Deploy'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={setupTab === id}
                      onClick={() => setSetupTab(id)}
                      className={`cursor-pointer rounded-[4px] px-2.5 py-1 font-medium transition ${
                        setupTab === id
                          ? 'bg-white text-[#111113] shadow-2xs ring-1 ring-[#E5E5E0]'
                          : 'text-[#52525B] hover:text-[#111113]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {setupTab === 'docker' && (
                <div className="space-y-3 text-[13px] text-[#52525B]">
                  <p>
                    The repository ships three container definitions so you never have to install
                    Postgres or Python globally:
                  </p>
                  <ul className="space-y-1.5 text-[12px]">
                    <li>
                      <code className="font-mono-code rounded bg-[#F2F2EE] px-1.5 py-0.5 text-[#111113]">
                        docker-compose.yml
                      </code>{' '}
                      — Starts PostgreSQL 16 with healthchecks and a persisted volume on port{' '}
                      <code className="font-mono-code text-[#111113]">5432</code>.
                    </li>
                    <li>
                      <code className="font-mono-code rounded bg-[#F2F2EE] px-1.5 py-0.5 text-[#111113]">
                        backend/Dockerfile
                      </code>{' '}
                      — Installs locked dependencies with{' '}
                      <code className="font-mono-code text-[#111113]">uv</code>, runs{' '}
                      <code className="font-mono-code text-[#111113]">alembic upgrade head</code> on
                      startup, and serves FastAPI on port{' '}
                      <code className="font-mono-code text-[#111113]">8000</code>.
                    </li>
                    <li>
                      <code className="font-mono-code rounded bg-[#F2F2EE] px-1.5 py-0.5 text-[#111113]">
                        frontend/Dockerfile
                      </code>{' '}
                      — Builds the Vite bundle with{' '}
                      <code className="font-mono-code text-[#111113]">VITE_API_BASE_URL</code> and
                      serves the SPA via Nginx.
                    </li>
                  </ul>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => copyCode('docker', dockerDbCmd)}
                      className="absolute top-2.5 right-2.5 inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#E5E5E0] bg-white px-2 py-1 text-[11px] font-medium text-[#111113]"
                    >
                      <Copy className="h-3 w-3" />
                      {copiedId === 'docker' ? 'Copied' : 'Copy'}
                    </button>
                    <pre className="font-mono-code overflow-x-auto rounded-md border border-[#E5E5E0] bg-[#F7F7F5] p-3 text-[11.5px] text-[#111113]">
                      {dockerDbCmd}
                    </pre>
                  </div>
                </div>
              )}

              {setupTab === 'local' && (
                <div className="space-y-3 text-[13px] text-[#52525B]">
                  <p>
                    Run directly on your machine using Python{' '}
                    <code className="font-mono-code rounded bg-[#F2F2EE] px-1.5 py-0.5 text-[11px] text-[#111113]">
                      uv
                    </code>{' '}
                    and Node. Point{' '}
                    <code className="font-mono-code rounded bg-[#F2F2EE] px-1.5 py-0.5 text-[11px] text-[#111113]">
                      DATABASE_URL
                    </code>{' '}
                    at either a local Postgres 16 database or a free Neon database (skipping Docker
                    entirely).
                  </p>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => copyCode('local', localNoDockerCmd)}
                      className="absolute top-2.5 right-2.5 inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#E5E5E0] bg-white px-2 py-1 text-[11px] font-medium text-[#111113]"
                    >
                      <Copy className="h-3 w-3" />
                      {copiedId === 'local' ? 'Copied' : 'Copy'}
                    </button>
                    <pre className="font-mono-code overflow-x-auto rounded-md border border-[#E5E5E0] bg-[#F7F7F5] p-3 text-[11.5px] text-[#111113]">
                      {localNoDockerCmd}
                    </pre>
                  </div>
                  <p className="text-[12px]">
                    Optional: seed the 300 resolved conversation archive from your local trace file:
                  </p>
                  <pre className="font-mono-code overflow-x-auto rounded-md border border-[#E5E5E0] bg-[#F7F7F5] p-3 text-[11.5px] text-[#111113]">
                    {seedCmd}
                  </pre>
                </div>
              )}

              {setupTab === 'cloud' && (
                <div className="space-y-3 text-[13px] text-[#52525B]">
                  <p>
                    Production hosting uses Neon Serverless Postgres plus two Vercel projects (
                    <code className="font-mono-code rounded bg-[#F2F2EE] px-1.5 py-0.5 text-[11px] text-[#111113]">
                      backend
                    </code>{' '}
                    and{' '}
                    <code className="font-mono-code rounded bg-[#F2F2EE] px-1.5 py-0.5 text-[11px] text-[#111113]">
                      frontend
                    </code>{' '}
                    root directories).
                  </p>
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    <a
                      href={NEON_CONSOLE_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-3 py-2.5 text-[12px] font-semibold text-[#111113] transition hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                    >
                      1. Create Neon DB
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    <a
                      href={VERCEL_BACKEND_DEPLOY_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-3 py-2.5 text-[12px] font-semibold text-[#111113] transition hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                    >
                      2. Vercel Backend
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                    <a
                      href={VERCEL_FRONTEND_DEPLOY_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-3 py-2.5 text-[12px] font-semibold text-[#111113] transition hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                    >
                      3. Vercel Frontend
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  </div>
                  <p className="text-[12px]">
                    After provisioning Neon, copy the pooled URL (with{' '}
                    <code className="font-mono-code rounded bg-[#F2F2EE] px-1.5 py-0.5 text-[11px] text-[#111113]">
                      -pooler
                    </code>
                    ) into{' '}
                    <code className="font-mono-code text-[11px] text-[#111113]">DATABASE_URL</code>{' '}
                    on Vercel, deploy both projects, and set{' '}
                    <code className="font-mono-code text-[11px] text-[#111113]">CORS_ORIGINS</code>{' '}
                    on the backend to your deployed frontend origin.
                  </p>
                </div>
              )}
            </section>

            <section className="overflow-hidden rounded-lg border border-[#E5E5E0] bg-white">
              <div className="border-b border-[#E5E5E0] bg-[#F7F7F5] px-5 py-3">
                <h2 className="font-display text-[14px] font-semibold text-[#111113]">
                  3. Required Environment Variables
                </h2>
              </div>
              <div className="divide-y divide-[#E5E5E0] text-[12px]">
                {ENV_VARS.map(([key, desc]) => (
                  <div key={key} className="flex items-center justify-between gap-4 px-5 py-2.5">
                    <code className="font-mono-code font-medium text-[#111113]">{key}</code>
                    <span className="text-right text-[11px] text-[#52525B]">{desc}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <aside className="lg:sticky lg:top-20 lg:col-span-5">
            <div className="space-y-4 rounded-lg border border-[#E5E5E0] bg-white p-5">
              <div>
                <h2 className="font-display text-[15px] font-bold text-[#111113]">
                  Eval Hook Playground
                </h2>
                <p className="mt-0.5 text-[12px] text-[#52525B]">
                  Test the automated grading endpoints against{' '}
                  <code className="font-mono-code rounded bg-[#F2F2EE] px-1 py-0.5 text-[10px] text-[#111113]">
                    {API_BASE_URL || 'configured API'}
                  </code>
                </p>
              </div>

              <form onSubmit={(e) => void runEvalStart(e)} className="space-y-2.5">
                <div>
                  <label
                    htmlFor="eval-awb-input"
                    className="mb-1 block text-[11px] font-medium text-[#52525B]"
                  >
                    Shipment AWB
                  </label>
                  <input
                    id="eval-awb-input"
                    name="awb"
                    type="text"
                    value={evalAwb}
                    onChange={(e) => setEvalAwb(e.target.value)}
                    placeholder="DLVS..."
                    className="font-mono-code h-8 w-full rounded-md border border-[#E5E5E0] bg-white px-2.5 text-[12px] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="eval-key-input"
                    className="mb-1 block text-[11px] font-medium text-[#52525B]"
                  >
                    TMS API Key (used for this request only)
                  </label>
                  <input
                    id="eval-key-input"
                    name="tms_api_key"
                    type="password"
                    autoComplete="off"
                    value={evalKey}
                    onChange={(e) => setEvalKey(e.target.value)}
                    placeholder="tms_..."
                    className="font-mono-code h-8 w-full rounded-md border border-[#E5E5E0] bg-white px-2.5 text-[12px] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={evalBusy || !evalAwb.trim() || !evalKey.trim()}
                  className="flex h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#1D4ED8] text-[12px] font-semibold text-white hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:bg-[#E4E4E7] disabled:text-[#71717A]"
                >
                  <Play className="h-3 w-3" />
                  Start Eval Conversation
                </button>
              </form>

              <form
                onSubmit={(e) => void runEvalMessage(e)}
                className="space-y-2.5 border-t border-[#E5E5E0] pt-4"
              >
                <div>
                  <label
                    htmlFor="eval-conv-input"
                    className="mb-1 block text-[11px] font-medium text-[#52525B]"
                  >
                    Conversation ID
                  </label>
                  <input
                    id="eval-conv-input"
                    name="conversation_id"
                    type="text"
                    value={evalConvId}
                    onChange={(e) => setEvalConvId(e.target.value)}
                    placeholder="Auto-filled after starting above"
                    className="font-mono-code h-8 w-full rounded-md border border-[#E5E5E0] bg-white px-2.5 text-[12px] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="eval-msg-input"
                    className="mb-1 block text-[11px] font-medium text-[#52525B]"
                  >
                    Customer message
                  </label>
                  <input
                    id="eval-msg-input"
                    name="text"
                    type="text"
                    value={evalMessage}
                    onChange={(e) => setEvalMessage(e.target.value)}
                    className="h-8 w-full rounded-md border border-[#E5E5E0] bg-white px-2.5 text-[12px] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={evalBusy || !evalConvId.trim() || !evalMessage.trim()}
                  className="flex h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-md border border-[#E5E5E0] bg-white text-[12px] font-medium text-[#111113] hover:bg-[#F7F7F5] disabled:cursor-not-allowed disabled:bg-[#F4F4F5] disabled:text-[#A1A1AA]"
                >
                  <Play className="h-3 w-3" />
                  Send Eval Turn
                </button>
              </form>

              {evalOutput && (
                <div className="rounded-md border border-[#E5E5E0] bg-[#F7F7F5] p-3">
                  <div className="font-mono-code mb-1.5 flex items-center justify-between text-[11px]">
                    <span
                      className={
                        evalOutput.status.startsWith('200')
                          ? 'font-semibold text-[#067647]'
                          : 'font-semibold text-[#B42318]'
                      }
                    >
                      {evalOutput.status}
                    </span>
                    <span className="text-[#71717A]">{evalOutput.ms} ms</span>
                  </div>
                  <pre className="font-mono-code max-h-48 overflow-auto text-[11px] text-[#111113]">
                    {evalOutput.body}
                  </pre>
                </div>
              )}
            </div>
          </aside>
        </div>
      </main>
    </div>
  )
}
