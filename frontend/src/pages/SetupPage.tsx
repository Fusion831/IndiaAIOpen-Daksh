import { useEffect, useState } from 'react'
import {
  CheckCircle2,
  Copy,
  Database,
  ExternalLink,
  GitBranch,
  Play,
  Rocket,
  Server,
  Terminal,
  XCircle,
} from 'lucide-react'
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
import FocusCard from '../components/FocusCard'
import PublicNavbar from '../components/PublicNavbar'

const GITHUB_URL = 'https://github.com/Fusion831/IndiaAIOpen-Daksh'
const NEON_CONSOLE_URL = 'https://console.neon.tech/app/projects'
const VERCEL_BACKEND_DEPLOY_URL =
  'https://vercel.com/new/clone?repository-url=https://github.com/Fusion831/IndiaAIOpen-Daksh&root-directory=backend&project-name=dellivery-ndr-api'
const VERCEL_FRONTEND_DEPLOY_URL =
  'https://vercel.com/new/clone?repository-url=https://github.com/Fusion831/IndiaAIOpen-Daksh&root-directory=frontend&project-name=dellivery-ndr-app'

interface LiveCheck {
  label: string
  ok: boolean | null
  detail: string
}

const BACKEND_ENV_VARS = [
  ['APP_ENV', 'production'],
  ['ENABLE_EVAL_HOOKS', 'true'],
  ['APP_SECRET_KEY', 'Random 32+ char secret (encrypts eval keys)'],
  ['DATABASE_URL', 'Neon pooled Postgres URL (-pooler)'],
  ['TMS_BASE_URL', 'Dellivery TMS sandbox base URL'],
  ['TMS_API_KEY', 'Default tenant API key'],
  ['GEMINI_API_KEY', 'Google GenAI API key'],
  ['GEMINI_MODEL', 'Gemini model identifier'],
  ['CORS_ORIGINS', 'Deployed frontend origin'],
] as const

export default function SetupPage() {
  const [checks, setChecks] = useState<LiveCheck[]>([
    { label: 'Neon PostgreSQL', ok: null, detail: 'Checking /health...' },
    { label: 'Resolved Eval Archive', ok: null, detail: 'Checking tickets...' },
    { label: 'Customer Test Profiles', ok: null, detail: 'Checking presets...' },
    { label: 'Verified Pincode Catalog', ok: null, detail: 'Checking pincodes...' },
    { label: 'Daily LLM Quota Tracker', ok: null, detail: 'Checking quota...' },
  ])
  const [copiedId, setCopiedId] = useState<string | null>(null)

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
          label: 'Neon PostgreSQL',
          ok: health?.services.database === 'ok',
          detail:
            health?.services.database === 'ok'
              ? `Connected (${health.environment})`
              : 'Database unreachable',
        },
        {
          label: 'Resolved Eval Archive',
          ok: (rt?.summary.total ?? 0) >= 300,
          detail: rt ? `${rt.summary.total} seeded · ${rt.summary.accuracy_pct}% accurate` : 'Error',
        },
        {
          label: 'Customer Test Profiles',
          ok: (profs?.filter((p) => p.is_preset).length ?? 0) >= 5,
          detail: profs
            ? `${profs.length} total (${profs.filter((p) => p.is_preset).length} presets)`
            : 'Error',
        },
        {
          label: 'Verified Pincode Catalog',
          ok: (pins?.serviceable.length ?? 0) > 0,
          detail: pins ? `${pins.serviceable.length} serviceable codes loaded` : 'Error',
        },
        {
          label: 'Daily LLM Quota Tracker',
          ok: quota !== null,
          detail: quota
            ? `${quota.daily_used}/${quota.daily_limit} used (${quota.storage})`
            : 'Error',
        },
      ])
    })
  }, [])

  const copyCode = (id: string, text: string) => {
    void navigator.clipboard?.writeText(text)
    setCopiedId(id)
    window.setTimeout(() => setCopiedId(null), 1600)
  }

  const runEvalStart = async () => {
    if (!evalAwb.trim() || !evalKey.trim()) return
    setEvalBusy(true)
    const started = performance.now()
    try {
      const res = await evalStartConversation(evalAwb.trim(), evalKey.trim())
      setEvalConvId(res.conversation_id)
      setEvalOutput({
        status: '200 OK',
        ms: Math.round(performance.now() - started),
        body: JSON.stringify(res, null, 2),
      })
    } catch (err) {
      setEvalOutput({
        status: 'ERROR',
        ms: Math.round(performance.now() - started),
        body: err instanceof Error ? err.message : 'Request failed',
      })
    } finally {
      setEvalBusy(false)
    }
  }

  const runEvalMessage = async () => {
    if (!evalConvId.trim() || !evalMessage.trim()) return
    setEvalBusy(true)
    const started = performance.now()
    try {
      const res = await evalSendMessage(evalConvId.trim(), evalMessage.trim())
      setEvalOutput({
        status: '200 OK',
        ms: Math.round(performance.now() - started),
        body: JSON.stringify(res, null, 2),
      })
    } catch (err) {
      setEvalOutput({
        status: 'ERROR',
        ms: Math.round(performance.now() - started),
        body: err instanceof Error ? err.message : 'Request failed',
      })
    } finally {
      setEvalBusy(false)
    }
  }

  const migrateCmd = `cd backend\nuv sync\nuv run alembic upgrade head\nuv run python ../scripts/seed_eval_tickets.py`
  const localRunCmd = `# Backend\ncd backend\nuv run fastapi dev app/main.py\n\n# Frontend\ncd frontend\nnpm install\nnpm run dev`
  const curlStartCmd = `curl -X POST "${API_BASE_URL || '<backend-url>'}/api/eval/conversations" \\\n  -H "Content-Type: application/json" \\\n  -d '{"awb":"<AWB>","tms_api_key":"<YOUR_TMS_KEY>"}'`

  return (
    <div className="min-h-screen bg-[#0A0B0E] text-[#F3F4F6]">
      <PublicNavbar />

      <main className="mx-auto max-w-[1280px] space-y-8 px-5 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.08em] text-[#6EE7B7] uppercase">
              Deployment & Architecture
            </p>
            <h1 className="font-display mt-1.5 text-[30px] font-bold tracking-[-0.025em] text-[#F3F4F6]">
              Setup & Auto-Deploy Hub
            </h1>
            <p className="mt-1.5 max-w-2xl text-[14px] text-[#9CA3AF]">
              Inspect live infrastructure health, jump directly to GitHub, Neon, or 1-click Vercel
              deployments, or test the automated eval hooks right below.
            </p>
          </div>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-[10px] bg-[#F3F4F6] px-4 py-2.5 text-[13px] font-semibold text-[#0A0B0E] transition hover:bg-white"
          >
            <GitBranch className="h-4 w-4" />
            View GitHub Repository
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            className="group rounded-[14px] border border-[#232730] bg-[#101216] p-5 transition hover:-translate-y-0.5 hover:border-[#3A404D]"
          >
            <GitBranch className="h-5 w-5 text-[#F3F4F6]" />
            <p className="font-display mt-3 text-[15px] font-semibold text-[#F3F4F6]">
              GitHub Repo
            </p>
            <p className="mt-1 text-[12px] text-[#9CA3AF]">
              Full backend, frontend, Alembic migrations & eval scripts.
            </p>
            <span className="mt-3 inline-flex items-center gap-1 text-[12px] font-medium text-[#6EE7B7]">
              Fusion831/IndiaAIOpen-Daksh
              <ExternalLink className="h-3 w-3" />
            </span>
          </a>

          <a
            href={NEON_CONSOLE_URL}
            target="_blank"
            rel="noreferrer"
            className="group rounded-[14px] border border-[#1E4433] bg-[#0F241A]/35 p-5 transition hover:-translate-y-0.5 hover:border-[#6EE7B7]"
          >
            <Database className="h-5 w-5 text-[#6EE7B7]" />
            <p className="font-display mt-3 text-[15px] font-semibold text-[#F3F4F6]">
              Provision Neon DB
            </p>
            <p className="mt-1 text-[12px] text-[#9CA3AF]">
              Create serverless PostgreSQL & copy pooled + unpooled URLs.
            </p>
            <span className="mt-3 inline-flex items-center gap-1 text-[12px] font-medium text-[#6EE7B7]">
              Open Neon Console
              <ExternalLink className="h-3 w-3" />
            </span>
          </a>

          <a
            href={VERCEL_BACKEND_DEPLOY_URL}
            target="_blank"
            rel="noreferrer"
            className="group rounded-[14px] border border-[#232730] bg-[#101216] p-5 transition hover:-translate-y-0.5 hover:border-[#F3F4F6]/60"
          >
            <Server className="h-5 w-5 text-[#E5E7EB]" />
            <p className="font-display mt-3 text-[15px] font-semibold text-[#F3F4F6]">
              Deploy Backend
            </p>
            <p className="mt-1 text-[12px] text-[#9CA3AF]">
              1-click Vercel FastAPI deploy pre-targeted to `/backend`.
            </p>
            <span className="mt-3 inline-flex items-center gap-1 text-[12px] font-medium text-[#F3F4F6]">
              Launch on Vercel
              <ExternalLink className="h-3 w-3" />
            </span>
          </a>

          <a
            href={VERCEL_FRONTEND_DEPLOY_URL}
            target="_blank"
            rel="noreferrer"
            className="group rounded-[14px] border border-[#232730] bg-[#101216] p-5 transition hover:-translate-y-0.5 hover:border-[#F3F4F6]/60"
          >
            <Rocket className="h-5 w-5 text-[#FCD34D]" />
            <p className="font-display mt-3 text-[15px] font-semibold text-[#F3F4F6]">
              Deploy Frontend
            </p>
            <p className="mt-1 text-[12px] text-[#9CA3AF]">
              1-click Vercel Vite SPA deploy pre-targeted to `/frontend`.
            </p>
            <span className="mt-3 inline-flex items-center gap-1 text-[12px] font-medium text-[#FCD34D]">
              Launch on Vercel
              <ExternalLink className="h-3 w-3" />
            </span>
          </a>
        </section>

        <FocusCard className="p-0">
          <div className="border-b border-[#232730] px-5 py-3.5">
            <h2 className="font-display text-[15px] font-semibold text-[#F3F4F6]">
              Live Deployment Status
            </h2>
            <p className="text-[12px] text-[#7D8596]">
              Real-time checks against active backend:{' '}
              <span className="font-mono-code text-[#E5E7EB]">
                {API_BASE_URL || 'not configured'}
              </span>
            </p>
          </div>
          <div className="grid divide-y divide-[#232730] sm:grid-cols-2 lg:grid-cols-5 lg:divide-x lg:divide-y-0">
            {checks.map((item) => (
              <div key={item.label} className="px-4 py-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[12px] font-medium text-[#E5E7EB]">{item.label}</p>
                  {item.ok === true ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#6EE7B7]" />
                  ) : item.ok === false ? (
                    <XCircle className="h-4 w-4 shrink-0 text-[#FCA5A5]" />
                  ) : (
                    <span className="h-2 w-2 rounded-full bg-[#7D8596]" />
                  )}
                </div>
                <p className="mt-1 text-[11px] text-[#7D8596]">{item.detail}</p>
              </div>
            ))}
          </div>
        </FocusCard>

        <section className="grid gap-5 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <h2 className="font-display text-[18px] font-semibold text-[#F3F4F6]">
              Step-by-Step Setup
            </h2>

            <FocusCard className="space-y-2.5 p-5">
              <div className="flex items-center justify-between">
                <span className="font-mono-code text-[11px] font-semibold text-[#6EE7B7]">
                  STEP 01 · NEON DATABASE
                </span>
                <a
                  href={NEON_CONSOLE_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] font-medium text-[#E5E7EB] underline underline-offset-2"
                >
                  Open Neon ↗
                </a>
              </div>
              <p className="text-[13px] text-[#9CA3AF]">
                Create a Postgres project in Neon (AWS US East 1 matches Vercel `iad1`). Save both
                the <strong className="text-[#F3F4F6]">pooled</strong> URL (`-pooler`) for runtime
                and the <strong className="text-[#F3F4F6]">unpooled</strong> URL for migrations.
              </p>
            </FocusCard>

            <FocusCard className="space-y-2.5 p-5">
              <div className="flex items-center justify-between">
                <span className="font-mono-code text-[11px] font-semibold text-[#6EE7B7]">
                  STEP 02 · MIGRATE & SEED 300 EVALS
                </span>
                <button
                  type="button"
                  onClick={() => copyCode('migrate', migrateCmd)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-[6px] border border-[#232730] bg-[#0A0B0E] px-2 py-1 text-[11px] text-[#E5E7EB] hover:border-[#3A404D]"
                >
                  <Copy className="h-3 w-3" />
                  {copiedId === 'migrate' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre className="font-mono-code overflow-x-auto rounded-[10px] border border-[#232730] bg-[#0A0B0E] p-3.5 text-[12px] text-[#E5E7EB]">
                {migrateCmd}
              </pre>
            </FocusCard>

            <FocusCard className="space-y-3 p-5">
              <span className="font-mono-code text-[11px] font-semibold text-[#6EE7B7]">
                STEP 03 · VERCEL ENVIRONMENT VARIABLES
              </span>
              <p className="text-[12px] text-[#9CA3AF]">
                Set these keys on the backend Vercel project (variable names only — zero secrets
                stored in Git). On the frontend project, set{' '}
                <code className="font-mono-code text-[#F3F4F6]">VITE_API_BASE_URL</code>.
              </p>
              <div className="overflow-hidden rounded-[10px] border border-[#232730] bg-[#0A0B0E]">
                <div className="divide-y divide-[#1E222A] text-[12px]">
                  {BACKEND_ENV_VARS.map(([key, desc]) => (
                    <div key={key} className="flex items-center justify-between gap-3 px-3.5 py-2">
                      <code className="font-mono-code text-[#6EE7B7]">{key}</code>
                      <span className="text-right text-[11px] text-[#7D8596]">{desc}</span>
                    </div>
                  ))}
                </div>
              </div>
            </FocusCard>

            <FocusCard className="space-y-2.5 p-5">
              <div className="flex items-center justify-between">
                <span className="font-mono-code text-[11px] font-semibold text-[#6EE7B7]">
                  STEP 04 · RUN LOCALLY
                </span>
                <button
                  type="button"
                  onClick={() => copyCode('local', localRunCmd)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-[6px] border border-[#232730] bg-[#0A0B0E] px-2 py-1 text-[11px] text-[#E5E7EB] hover:border-[#3A404D]"
                >
                  <Copy className="h-3 w-3" />
                  {copiedId === 'local' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <pre className="font-mono-code overflow-x-auto rounded-[10px] border border-[#232730] bg-[#0A0B0E] p-3.5 text-[12px] text-[#E5E7EB]">
                {localRunCmd}
              </pre>
            </FocusCard>
          </div>

          <div className="space-y-4 lg:col-span-5">
            <h2 className="font-display text-[18px] font-semibold text-[#F3F4F6]">
              Eval Hook Playground
            </h2>

            <FocusCard className="space-y-3 p-5">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#E5E7EB]">
                  <Terminal className="h-4 w-4 text-[#6EE7B7]" />
                  Live Automated Grader Endpoints
                </span>
                <button
                  type="button"
                  onClick={() => copyCode('curl', curlStartCmd)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-[6px] border border-[#232730] bg-[#0A0B0E] px-2 py-1 text-[11px] text-[#E5E7EB]"
                >
                  <Copy className="h-3 w-3" />
                  {copiedId === 'curl' ? 'Copied' : 'Copy cURL'}
                </button>
              </div>

              <div className="space-y-2.5">
                <input
                  type="text"
                  value={evalAwb}
                  onChange={(e) => setEvalAwb(e.target.value)}
                  placeholder="Shipment AWB (e.g. DLVS...)"
                  className="font-mono-code w-full rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2 text-[12px] text-[#F3F4F6] placeholder-[#7D8596] focus:border-[#3A404D] focus:outline-none"
                />
                <input
                  type="password"
                  value={evalKey}
                  onChange={(e) => setEvalKey(e.target.value)}
                  placeholder="Your TMS API Key (not saved)"
                  className="font-mono-code w-full rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2 text-[12px] text-[#F3F4F6] placeholder-[#7D8596] focus:border-[#3A404D] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={evalBusy || !evalAwb.trim() || !evalKey.trim()}
                  onClick={() => void runEvalStart()}
                  className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-[8px] bg-[#F3F4F6] px-3.5 py-2 text-[12px] font-semibold text-[#0A0B0E] transition hover:bg-white disabled:opacity-50"
                >
                  <Play className="h-3.5 w-3.5" />
                  POST /api/eval/conversations
                </button>
              </div>

              <div className="space-y-2.5 border-t border-[#232730] pt-3">
                <input
                  type="text"
                  value={evalConvId}
                  onChange={(e) => setEvalConvId(e.target.value)}
                  placeholder="Conversation ID (auto-filled above)"
                  className="font-mono-code w-full rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2 text-[12px] text-[#F3F4F6] placeholder-[#7D8596] focus:border-[#3A404D] focus:outline-none"
                />
                <input
                  type="text"
                  value={evalMessage}
                  onChange={(e) => setEvalMessage(e.target.value)}
                  placeholder="Customer reply text"
                  className="w-full rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2 text-[12px] text-[#F3F4F6] placeholder-[#7D8596] focus:border-[#3A404D] focus:outline-none"
                />
                <button
                  type="button"
                  disabled={evalBusy || !evalConvId.trim() || !evalMessage.trim()}
                  onClick={() => void runEvalMessage()}
                  className="flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-[8px] border border-[#3A404D] bg-[#1C2028] px-3.5 py-2 text-[12px] font-medium text-[#F3F4F6] transition hover:bg-[#242934] disabled:opacity-50"
                >
                  <Play className="h-3.5 w-3.5" />
                  POST /api/eval/conversations/:id/messages
                </button>
              </div>

              {evalOutput && (
                <div className="space-y-1.5 rounded-[10px] border border-[#232730] bg-[#0A0B0E] p-3">
                  <div className="font-mono-code flex items-center justify-between text-[11px]">
                    <span
                      className={
                        evalOutput.status.startsWith('200') ? 'text-[#6EE7B7]' : 'text-[#FCA5A5]'
                      }
                    >
                      {evalOutput.status}
                    </span>
                    <span className="text-[#7D8596]">{evalOutput.ms} ms</span>
                  </div>
                  <pre className="font-mono-code max-h-56 overflow-auto text-[11px] text-[#E5E7EB]">
                    {evalOutput.body}
                  </pre>
                </div>
              )}

              <pre className="font-mono-code overflow-x-auto rounded-[10px] border border-[#232730] bg-[#0A0B0E] p-3 text-[10px] text-[#9CA3AF]">
                {curlStartCmd}
              </pre>
            </FocusCard>
          </div>
        </section>
      </main>
    </div>
  )
}
