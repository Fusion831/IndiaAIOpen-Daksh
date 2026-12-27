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
import { useLanguage } from '../context/useLanguage'
import { UI_STRINGS } from '../i18n'

const GITHUB_URL = 'https://github.com/Fusion831/IndiaAIOpen-Daksh'
const FORK_URL = 'https://github.com/Fusion831/IndiaAIOpen-Daksh/fork'
const NEON_CONSOLE_URL = 'https://console.neon.tech/app/projects'
const VERCEL_BACKEND_DEPLOY_URL =
  'https://vercel.com/new/clone?repository-url=https://github.com/Fusion831/IndiaAIOpen-Daksh&root-directory=backend&project-name=dellivery-ndr-api'
const VERCEL_FRONTEND_DEPLOY_URL =
  'https://vercel.com/new/clone?repository-url=https://github.com/Fusion831/IndiaAIOpen-Daksh&root-directory=frontend&project-name=dellivery-ndr-app'

type SetupTab = 'docker' | 'local' | 'cloud'

interface RawChecks {
  dbOk: boolean | null
  env: string
  ticketsTotal: number | null
  profilesCount: number | null
  presetsOk: boolean | null
  pincodesCount: number | null
  quotaUsed: number | null
  quotaLimit: number | null
}

const ENV_KEYS = [
  'DATABASE_URL',
  'DATABASE_URL_UNPOOLED',
  'TMS_BASE_URL',
  'TMS_API_KEY',
  'GEMINI_API_KEY',
  'GEMINI_MODEL',
  'ENABLE_EVAL_HOOKS',
  'CORS_ORIGINS',
  'VITE_API_BASE_URL',
] as const

export default function SetupPage() {
  const { language } = useLanguage()
  const strings = UI_STRINGS[language]
  const t = strings.setup
  const common = strings.common

  const [setupTab, setSetupTab] = useState<SetupTab>('docker')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [rawChecks, setRawChecks] = useState<RawChecks>({
    dbOk: null,
    env: '',
    ticketsTotal: null,
    profilesCount: null,
    presetsOk: null,
    pincodesCount: null,
    quotaUsed: null,
    quotaLimit: null,
  })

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
      setRawChecks({
        dbOk: health ? health.services.database === 'ok' : false,
        env: health?.environment ?? '',
        ticketsTotal: rt ? rt.summary.total : null,
        profilesCount: profs ? profs.length : null,
        presetsOk: profs ? profs.filter((p) => p.is_preset).length >= 5 : false,
        pincodesCount: pins ? pins.serviceable.length : null,
        quotaUsed: quota ? quota.daily_used : null,
        quotaLimit: quota ? quota.daily_limit : null,
      })
    })
  }, [])

  const checks = [
    {
      label: t.liveChecks.database,
      ok: rawChecks.dbOk,
      detail:
        rawChecks.dbOk === null
          ? common.checking
          : rawChecks.dbOk
            ? t.liveChecks.online(rawChecks.env)
            : t.liveChecks.unreachable,
    },
    {
      label: t.liveChecks.ticketArchive,
      ok: rawChecks.ticketsTotal === null ? null : rawChecks.ticketsTotal >= 300,
      detail:
        rawChecks.ticketsTotal === null
          ? common.checking
          : t.liveChecks.ticketsCount(rawChecks.ticketsTotal),
    },
    {
      label: t.liveChecks.testProfiles,
      ok: rawChecks.presetsOk,
      detail:
        rawChecks.profilesCount === null
          ? common.checking
          : t.liveChecks.profilesCount(rawChecks.profilesCount),
    },
    {
      label: t.liveChecks.pincodes,
      ok: rawChecks.pincodesCount === null ? null : rawChecks.pincodesCount > 0,
      detail:
        rawChecks.pincodesCount === null
          ? common.checking
          : t.liveChecks.serviceableCount(rawChecks.pincodesCount),
    },
    {
      label: t.liveChecks.dailyQuota,
      ok: rawChecks.quotaUsed === null ? null : true,
      detail:
        rawChecks.quotaUsed === null || rawChecks.quotaLimit === null
          ? common.checking
          : t.liveChecks.usedCount(rawChecks.quotaUsed, rawChecks.quotaLimit),
    },
  ]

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
        body: err instanceof Error ? err.message : t.requestFailed,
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
        body: err instanceof Error ? err.message : t.requestFailed,
      })
    } finally {
      setEvalBusy(false)
    }
  }

  const cloneCmd = `git clone https://github.com/<your-username>/IndiaAIOpen-Daksh.git\ncd IndiaAIOpen-Daksh\ncp .env.example .env`
  const dockerDbCmd = `docker compose up -d\n\ndocker build -t dellivery-backend ./backend\ndocker run --env-file .env --add-host=host.docker.internal:host-gateway \\\n  -e DATABASE_URL=postgresql+psycopg://postgres:postgres@host.docker.internal:5432/dellivery \\\n  -p 8000:8000 dellivery-backend\n\ndocker build --build-arg VITE_API_BASE_URL=http://localhost:8000 \\\n  -t dellivery-frontend ./frontend\ndocker run -p 5173:80 dellivery-frontend`
  const localNoDockerCmd = `cd backend\nuv sync\nuv run alembic upgrade head\nuv run fastapi dev app/main.py\n\ncd frontend\nnpm install\nnpm run dev`
  const seedCmd = `cd backend\nuv run python ../scripts/seed_eval_tickets.py`

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#111113]">
      <PublicNavbar />

      <main className="mx-auto max-w-[1280px] space-y-6 px-5 py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono-code text-[11px] font-semibold tracking-[0.08em] text-[#1D4ED8] uppercase">
              {t.eyebrow}
            </p>
            <h1 className="font-display mt-1 text-[28px] font-bold tracking-[-0.025em] text-[#111113]">
              {t.title}
            </h1>
            <p className="mt-1 max-w-2xl text-[14px] text-[#52525B]">{t.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={FORK_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#1D4ED8] px-3.5 text-[12px] font-semibold whitespace-nowrap text-white transition hover:bg-[#1E40AF]"
            >
              <GitBranch className="h-3.5 w-3.5" />
              {t.forkRepo}
            </a>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E5E5E0] bg-white px-3.5 text-[12px] font-medium whitespace-nowrap text-[#111113] transition hover:bg-[#F2F2EE]"
            >
              {t.viewGithub}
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
                  {t.step1Title}
                </h2>
                <button
                  type="button"
                  onClick={() => copyCode('clone', cloneCmd)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-2 py-1 text-[11px] font-medium whitespace-nowrap text-[#111113]"
                >
                  <Copy className="h-3 w-3" />
                  {copiedId === 'clone' ? common.copied : common.copy}
                </button>
              </div>
              <p className="mt-1.5 text-[13px] text-[#52525B]">
                {t.step1Prefix}{' '}
                <code className="font-mono-code rounded bg-[#F2F2EE] px-1.5 py-0.5 text-[11px] text-[#111113]">
                  Fusion831/IndiaAIOpen-Daksh
                </code>{' '}
                {t.step1Middle}{' '}
                <code className="font-mono-code rounded bg-[#F2F2EE] px-1.5 py-0.5 text-[11px] text-[#111113]">
                  .env.example
                </code>{' '}
                {t.step1To}{' '}
                <code className="font-mono-code rounded bg-[#F2F2EE] px-1.5 py-0.5 text-[11px] text-[#111113]">
                  .env
                </code>
                {t.step1End}
              </p>
              <pre className="font-mono-code mt-3 overflow-x-auto rounded-md border border-[#E5E5E0] bg-[#F7F7F5] p-3 text-[12px] text-[#111113]">
                {cloneCmd}
              </pre>
              <div className="mt-3 grid gap-2 text-[12px] text-[#52525B] sm:grid-cols-2">
                <div className="rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-3 py-2">
                  <strong className="text-[#111113]">{t.withDockerLabel}:</strong> {t.withDockerReq}
                </div>
                <div className="rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-3 py-2">
                  <strong className="text-[#111113]">{t.withoutDockerLabel}:</strong>{' '}
                  {t.withoutDockerReq}
                </div>
              </div>
            </section>

            <section className="rounded-lg border border-[#E5E5E0] bg-white p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-[16px] font-bold text-[#111113]">
                  {t.step2Title}
                </h2>
                <div
                  role="tablist"
                  aria-label={t.setupMethodAria}
                  className="inline-flex rounded-md border border-[#E5E5E0] bg-[#F2F2EE] p-0.5 text-[12px]"
                >
                  {(
                    [
                      ['docker', t.tabDocker],
                      ['local', t.tabLocal],
                      ['cloud', t.tabCloud],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={setupTab === id}
                      onClick={() => setSetupTab(id)}
                      className={`cursor-pointer rounded-[4px] px-2.5 py-1 font-medium whitespace-nowrap transition ${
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
                  <p>{t.dockerIntro}</p>
                  <ul className="space-y-1.5 text-[12px]">
                    <li>
                      <code className="font-mono-code rounded bg-[#F2F2EE] px-1.5 py-0.5 text-[#111113]">
                        docker-compose.yml
                      </code>{' '}
                      — {t.dockerComposeDesc}
                    </li>
                    <li>
                      <code className="font-mono-code rounded bg-[#F2F2EE] px-1.5 py-0.5 text-[#111113]">
                        backend/Dockerfile
                      </code>{' '}
                      — {t.dockerBackendDesc}
                    </li>
                    <li>
                      <code className="font-mono-code rounded bg-[#F2F2EE] px-1.5 py-0.5 text-[#111113]">
                        frontend/Dockerfile
                      </code>{' '}
                      — {t.dockerFrontendDesc}
                    </li>
                  </ul>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => copyCode('docker', dockerDbCmd)}
                      className="absolute top-2.5 right-2.5 inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#E5E5E0] bg-white px-2 py-1 text-[11px] font-medium text-[#111113]"
                    >
                      <Copy className="h-3 w-3" />
                      {copiedId === 'docker' ? common.copied : common.copy}
                    </button>
                    <pre className="font-mono-code overflow-x-auto rounded-md border border-[#E5E5E0] bg-[#F7F7F5] p-3 text-[11.5px] text-[#111113]">
                      {dockerDbCmd}
                    </pre>
                  </div>
                </div>
              )}

              {setupTab === 'local' && (
                <div className="space-y-3 text-[13px] text-[#52525B]">
                  <p>{t.localIntro}</p>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => copyCode('local', localNoDockerCmd)}
                      className="absolute top-2.5 right-2.5 inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#E5E5E0] bg-white px-2 py-1 text-[11px] font-medium text-[#111113]"
                    >
                      <Copy className="h-3 w-3" />
                      {copiedId === 'local' ? common.copied : common.copy}
                    </button>
                    <pre className="font-mono-code overflow-x-auto rounded-md border border-[#E5E5E0] bg-[#F7F7F5] p-3 text-[11.5px] text-[#111113]">
                      {localNoDockerCmd}
                    </pre>
                  </div>
                  <p className="text-[12px]">{t.localSeedNote}</p>
                  <pre className="font-mono-code overflow-x-auto rounded-md border border-[#E5E5E0] bg-[#F7F7F5] p-3 text-[11.5px] text-[#111113]">
                    {seedCmd}
                  </pre>
                </div>
              )}

              {setupTab === 'cloud' && (
                <div className="space-y-3 text-[13px] text-[#52525B]">
                  <p>{t.cloudIntro}</p>
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    <a
                      href={NEON_CONSOLE_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between gap-2 rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-3 py-2.5 text-[12px] font-semibold text-[#111113] transition hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                    >
                      <span>{t.cloudStep1}</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    </a>
                    <a
                      href={VERCEL_BACKEND_DEPLOY_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between gap-2 rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-3 py-2.5 text-[12px] font-semibold text-[#111113] transition hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                    >
                      <span>{t.cloudStep2}</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    </a>
                    <a
                      href={VERCEL_FRONTEND_DEPLOY_URL}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between gap-2 rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-3 py-2.5 text-[12px] font-semibold text-[#111113] transition hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                    >
                      <span>{t.cloudStep3}</span>
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                    </a>
                  </div>
                  <p className="text-[12px]">{t.cloudNote}</p>
                </div>
              )}
            </section>

            <section className="overflow-hidden rounded-lg border border-[#E5E5E0] bg-white">
              <div className="border-b border-[#E5E5E0] bg-[#F7F7F5] px-5 py-3">
                <h2 className="font-display text-[14px] font-semibold text-[#111113]">
                  {t.step3Title}
                </h2>
              </div>
              <div className="divide-y divide-[#E5E5E0] text-[12px]">
                {ENV_KEYS.map((key) => (
                  <div key={key} className="flex items-center justify-between gap-4 px-5 py-2.5">
                    <code className="font-mono-code font-medium text-[#111113]">{key}</code>
                    <span className="text-right text-[11px] text-[#52525B]">{t.envVars[key]}</span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <aside className="lg:sticky lg:top-20 lg:col-span-5">
            <div className="space-y-4 rounded-lg border border-[#E5E5E0] bg-white p-5">
              <div>
                <h2 className="font-display text-[15px] font-bold text-[#111113]">
                  {t.playgroundTitle}
                </h2>
                <p className="mt-0.5 text-[12px] text-[#52525B]">
                  {t.playgroundSubtitle}{' '}
                  <code className="font-mono-code rounded bg-[#F2F2EE] px-1 py-0.5 text-[10px] text-[#111113]">
                    {API_BASE_URL || t.configuredApi}
                  </code>
                </p>
              </div>

              <form onSubmit={(e) => void runEvalStart(e)} className="space-y-2.5">
                <div>
                  <label
                    htmlFor="eval-awb-input"
                    className="mb-1 block text-[11px] font-medium text-[#52525B]"
                  >
                    {t.awbLabel}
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
                    {t.tmsKeyLabel}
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
                  {t.startEvalBtn}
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
                    {t.convIdLabel}
                  </label>
                  <input
                    id="eval-conv-input"
                    name="conversation_id"
                    type="text"
                    value={evalConvId}
                    onChange={(e) => setEvalConvId(e.target.value)}
                    placeholder={t.convIdPlaceholder}
                    className="font-mono-code h-8 w-full rounded-md border border-[#E5E5E0] bg-white px-2.5 text-[12px] focus:border-[#1D4ED8] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="eval-msg-input"
                    className="mb-1 block text-[11px] font-medium text-[#52525B]"
                  >
                    {t.customerMsgLabel}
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
                  {t.sendEvalBtn}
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
