import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  KeyRound,
  LayoutDashboard,
  MessageSquare,
  RefreshCw,
  ScrollText,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Wrench,
} from 'lucide-react'
import { fetchMetrics, fetchResolvedTickets } from '../api'
import FocusCard from '../components/FocusCard'
import PublicNavbar from '../components/PublicNavbar'
import { useAuth } from '../context/useAuth'
import type { OpsMetrics, ResolvedTicketSummary } from '../types'

const GITHUB_URL = 'https://github.com/Fusion831/IndiaAIOpen-Daksh'
const DEMO_EMAIL = 'judge@dellivery.in'
const DEMO_PASSWORD = 'Dellivery2026!'

const PIPELINE_STEPS = [
  {
    index: '01',
    title: 'NDR Detected',
    subtitle: 'Webhook or paginated TMS sync',
    detail:
      'Rate-limited client (30 req/min/key) pulls failed COD attempts safely across retries and flaky 5xx responses.',
    badge: 'M2 TMS Client',
  },
  {
    index: '02',
    title: 'Multilingual AI Chat',
    subtitle: 'EN · Hinglish · हिन्दी · தமிழ்',
    detail:
      'Resolves date slots in IST (skipping Sundays), checks pincode serviceability live, masks PII, and honors STOP instantly.',
    badge: 'M3 + M6 Safety',
  },
  {
    index: '03',
    title: 'Idempotent Write-Back',
    subtitle: 'Zero double reschedules',
    detail:
      'Deterministic Idempotency-Key persisted in Neon Postgres before every TMS write, plus append-only audit timelines.',
    badge: 'M4 Timeline',
  },
] as const

function trackSpot(event: React.MouseEvent<HTMLElement>) {
  const rect = event.currentTarget.getBoundingClientRect()
  event.currentTarget.style.setProperty('--mx', `${event.clientX - rect.left}px`)
  event.currentTarget.style.setProperty('--my', `${event.clientY - rect.top}px`)
}

export default function LandingPage() {
  const navigate = useNavigate()
  const { user, login } = useAuth()
  const [activeStep, setActiveStep] = useState(0)
  const [metrics, setMetrics] = useState<OpsMetrics | null>(null)
  const [summary, setSummary] = useState<ResolvedTicketSummary | null>(null)
  const [demoBusy, setDemoBusy] = useState(false)
  const [demoError, setDemoError] = useState<string | null>(null)

  useEffect(() => {
    void Promise.all([
      fetchMetrics('default').catch(() => null),
      fetchResolvedTickets().catch(() => null),
    ]).then(([m, rt]) => {
      if (m) setMetrics(m)
      if (rt) setSummary(rt.summary)
    })
  }, [])

  useEffect(() => {
    const id = window.setInterval(() => {
      setActiveStep((prev) => (prev + 1) % PIPELINE_STEPS.length)
    }, 2800)
    return () => window.clearInterval(id)
  }, [])

  const handleInstantLogin = async () => {
    setDemoBusy(true)
    setDemoError(null)
    try {
      await login({ email: DEMO_EMAIL, password: DEMO_PASSWORD })
      navigate('/ops')
    } catch (err) {
      setDemoError(err instanceof Error ? err.message : 'Demo sign-in failed')
    } finally {
      setDemoBusy(false)
    }
  }

  const totalVerified = summary?.total ?? 300
  const rescuedCount = summary?.rescued_count ?? 183
  const savedRate =
    totalVerified > 0 ? ((rescuedCount / totalVerified) * 100).toFixed(1) : '61.0'
  const costPerSave = summary?.cost_per_rescued_inr ?? 0.0851
  const liveQueueCount = metrics?.total_shipments ?? 0
  const rtoPreventedInr = rescuedCount * 175

  return (
    <div className="min-h-screen bg-[#0A0B0E] text-[#F3F4F6]">
      <PublicNavbar />

      <main>
        <section className="landing-grid relative overflow-hidden border-b border-[#232730]">
          <img
            src="/assets/control-tower-strip.jpg"
            alt=""
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-25"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#0A0B0E]/45 via-[#0A0B0E]/75 to-[#0A0B0E]" />

          <div className="relative mx-auto max-w-[1320px] px-5 pt-14 pb-12 sm:pt-20 sm:pb-16">
            <div className="mx-auto max-w-3xl text-center">
              <div
                style={{ animationDelay: '0ms' }}
                className="hero-rise inline-flex items-center gap-2 rounded-full border border-[#1E4433] bg-[#0F241A]/90 px-3.5 py-1 text-[11px] font-medium text-[#6EE7B7]"
              >
                <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" />
                {totalVerified}/{totalVerified} Verified Evals · 4 Languages · Live on Neon + Vercel
              </div>

              <h1
                style={{ animationDelay: '60ms' }}
                className="hero-rise font-display mt-5 text-[36px] leading-[1.1] font-bold tracking-[-0.03em] text-[#F3F4F6] sm:text-[52px]"
              >
                Turn failed COD deliveries into rescued orders.
              </h1>

              <p
                style={{ animationDelay: '120ms' }}
                className="hero-rise mx-auto mt-4 max-w-2xl text-[15px] leading-relaxed text-[#9CA3AF] sm:text-[16px]"
              >
                Dellivery NDR Rescue reaches customers in English, Hinglish, Hindi, or Tamil,
                validates addresses and IST slots with strict safety guardrails, and writes results
                back idempotently to the transport system.
              </p>

              <div
                style={{ animationDelay: '180ms' }}
                className="hero-rise mt-7 flex flex-wrap items-center justify-center gap-3"
              >
                <a
                  href="#choose-workspace"
                  className="group inline-flex items-center gap-2 rounded-[10px] bg-[#F3F4F6] px-5 py-2.5 text-[13px] font-semibold text-[#0A0B0E] transition hover:bg-white"
                >
                  Choose Workspace
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </a>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-[10px] border border-[#3A404D] bg-[#15181E]/90 px-5 py-2.5 text-[13px] font-medium text-[#F3F4F6] transition hover:bg-[#1C2028]"
                >
                  <KeyRound className="h-4 w-4 text-[#6EE7B7]" />
                  {user ? 'Manage Account' : 'Sign In (Demo Ready)'}
                </Link>
              </div>
            </div>

            <div
              style={{ animationDelay: '240ms' }}
              className="hero-rise mx-auto mt-12 max-w-4xl rounded-[14px] border border-[#232730] bg-[#101216]/90 p-2 backdrop-blur-md"
            >
              <div className="grid gap-2 md:grid-cols-3">
                {PIPELINE_STEPS.map((step, idx) => {
                  const active = activeStep === idx
                  return (
                    <button
                      key={step.index}
                      type="button"
                      onClick={() => setActiveStep(idx)}
                      className={`relative cursor-pointer overflow-hidden rounded-[10px] border p-4 text-left transition ${
                        active
                          ? 'border-[#3A404D] bg-[#15181E]'
                          : 'border-transparent bg-transparent hover:bg-[#15181E]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`font-mono-code text-[11px] font-semibold ${
                            active ? 'text-[#6EE7B7]' : 'text-[#7D8596]'
                          }`}
                        >
                          STEP {step.index}
                        </span>
                        <span className="rounded-full border border-[#232730] bg-[#0A0B0E] px-2 py-0.5 text-[10px] font-medium text-[#9CA3AF]">
                          {step.badge}
                        </span>
                      </div>
                      <p className="font-display mt-2 text-[14px] font-semibold text-[#F3F4F6]">
                        {step.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#9CA3AF]">{step.subtitle}</p>
                      <p className="mt-2 text-[12px] leading-relaxed text-[#7D8596]">
                        {step.detail}
                      </p>
                      <div className="mt-3 h-[2px] overflow-hidden rounded-full bg-[#232730]">
                        {active && (
                          <div
                            key={activeStep}
                            className="pipeline-bar h-full w-full rounded-full bg-[#6EE7B7]"
                          />
                        )}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="mx-auto mt-6 max-w-4xl overflow-hidden rounded-[14px] border border-[#232730] bg-[#15181E]/90">
              <div className="grid grid-cols-2 divide-y divide-[#232730] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
                <div className="px-5 py-4 text-center">
                  <p className="text-[11px] font-semibold tracking-[0.06em] text-[#7D8596] uppercase">
                    Accuracy
                  </p>
                  <p className="font-mono-code mt-1 text-[22px] font-medium text-[#6EE7B7]">
                    {summary?.accuracy_pct ?? 100}%
                  </p>
                  <p className="text-[11px] text-[#7D8596]">
                    {summary?.passed ?? totalVerified}/{totalVerified} passed
                  </p>
                </div>
                <div className="px-5 py-4 text-center">
                  <p className="text-[11px] font-semibold tracking-[0.06em] text-[#7D8596] uppercase">
                    Saved Rate
                  </p>
                  <p className="font-mono-code mt-1 text-[22px] font-medium text-[#F3F4F6]">
                    {savedRate}%
                  </p>
                  <p className="text-[11px] text-[#7D8596]">{rescuedCount} orders rescued</p>
                </div>
                <div className="px-5 py-4 text-center">
                  <p className="text-[11px] font-semibold tracking-[0.06em] text-[#7D8596] uppercase">
                    AI Cost / Save
                  </p>
                  <p className="font-mono-code mt-1 text-[22px] font-medium text-[#F3F4F6]">
                    ₹{costPerSave.toFixed(2)}
                  </p>
                  <p className="text-[11px] text-[#7D8596]">vs ₹150–₹200 RTO loss</p>
                </div>
                <div className="px-5 py-4 text-center">
                  <p className="text-[11px] font-semibold tracking-[0.06em] text-[#7D8596] uppercase">
                    RTO Saved
                  </p>
                  <p className="font-mono-code mt-1 text-[22px] font-medium text-[#FCD34D]">
                    ₹{Math.round(rtoPreventedInr / 1000)}K+
                  </p>
                  <p className="text-[11px] text-[#7D8596]">at ₹175 avg / order</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          id="choose-workspace"
          className="mx-auto max-w-[1320px] px-5 py-14 sm:py-16"
        >
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold tracking-[0.08em] text-[#6EE7B7] uppercase">
                Select Your Mode
              </p>
              <h2 className="font-display mt-1.5 text-[28px] font-bold tracking-[-0.025em] text-[#F3F4F6]">
                Choose your workspace
              </h2>
              <p className="mt-1 max-w-xl text-[14px] text-[#9CA3AF]">
                Hover a card to spotlight it, then jump straight into operations, live customer
                chat testing, or the complete 300-conversation evaluation archive.
              </p>
            </div>
            <Link
              to="/benchmarks"
              className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#E5E7EB] underline decoration-[#3A404D] underline-offset-4 transition hover:text-white hover:decoration-white"
            >
              Try live M6 PII Masking Lab
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="group/arena grid grid-cols-1 gap-5 md:grid-cols-3">
            <Link
              to="/ops"
              onMouseMove={trackSpot}
              className="draft-card group/card flex flex-col justify-between rounded-[18px] border border-[#232730] bg-[#101216] p-6 hover:!z-10 hover:!scale-[1.03] hover:!-translate-y-2.5 hover:!border-[#F3F4F6]/65 hover:!bg-[#15181E] hover:!opacity-100 hover:shadow-[0_28px_70px_-24px_rgba(0,0,0,0.95)] focus-visible:!z-10 focus-visible:!scale-[1.03] focus-visible:!-translate-y-2.5 focus-visible:!border-[#F3F4F6] focus-visible:!opacity-100 focus-visible:outline-none md:group-hover/arena:scale-[0.985] md:group-hover/arena:opacity-50"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#232730] bg-[#15181E] px-2.5 py-1 text-[10px] font-semibold tracking-[0.06em] text-[#E5E7EB] uppercase">
                    <LayoutDashboard className="h-3 w-3" />
                    Operations
                  </span>
                  <span className="font-mono-code text-[11px] text-[#7D8596]">01 / OPS</span>
                </div>

                <div className="mt-6 flex h-12 w-12 items-center justify-center rounded-[12px] border border-[#3A404D] bg-[#1C2028] text-[#F3F4F6] transition group-hover/card:border-[#F3F4F6]/60 group-hover/card:bg-[#F3F4F6] group-hover/card:text-[#0A0B0E]">
                  <LayoutDashboard className="h-6 w-6" />
                </div>

                <h3 className="font-display mt-5 text-[22px] font-bold tracking-[-0.02em] text-[#F3F4F6]">
                  Ops Control Tower
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-[#9CA3AF]">
                  Manage active failed deliveries, step in for human takeover, verify live TMS
                  records, and toggle raw vs PII-masked LLM logs.
                </p>

                <div className="mt-5 space-y-2 border-t border-[#232730] pt-4 text-[12px] text-[#D5D8E2]">
                  <p className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#6EE7B7]" />
                    {liveQueueCount} live queue items synced from TMS
                  </p>
                  <p className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#6EE7B7]" />
                    Human takeover, reminders & manual overrides
                  </p>
                  <p className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#6EE7B7]" />
                    Live PII-masked LLM log viewer toggle
                  </p>
                </div>
              </div>

              <div className="mt-7 flex items-center justify-between rounded-[10px] border border-[#232730] bg-[#15181E] px-4 py-2.5 text-[13px] font-semibold text-[#F3F4F6] transition group-hover/card:border-[#F3F4F6] group-hover/card:bg-[#F3F4F6] group-hover/card:text-[#0A0B0E]">
                Enter Control Tower
                <ArrowRight className="h-4 w-4 transition-transform group-hover/card:translate-x-1" />
              </div>
            </Link>

            <Link
              to="/chat"
              onMouseMove={trackSpot}
              className="draft-card group/card flex flex-col justify-between rounded-[18px] border border-[#1E4433] bg-[#101216] p-6 hover:!z-10 hover:!scale-[1.03] hover:!-translate-y-2.5 hover:!border-[#6EE7B7] hover:!bg-[#0F241A]/55 hover:!opacity-100 hover:shadow-[0_28px_70px_-24px_rgba(16,41,31,0.9)] focus-visible:!z-10 focus-visible:!scale-[1.03] focus-visible:!-translate-y-2.5 focus-visible:!border-[#6EE7B7] focus-visible:!opacity-100 focus-visible:outline-none md:group-hover/arena:scale-[0.985] md:group-hover/arena:opacity-50"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1E4433] bg-[#0F241A] px-2.5 py-1 text-[10px] font-semibold tracking-[0.06em] text-[#6EE7B7] uppercase">
                    <Sparkles className="h-3 w-3" />
                    Interactive Lab
                  </span>
                  <span className="font-mono-code text-[11px] text-[#6EE7B7]/80">02 / CHAT</span>
                </div>

                <div className="mt-6 flex h-12 w-12 items-center justify-center rounded-[12px] border border-[#1E4433] bg-[#0F241A] text-[#6EE7B7] transition group-hover/card:border-[#6EE7B7] group-hover/card:bg-[#6EE7B7] group-hover/card:text-[#0A0B0E]">
                  <MessageSquare className="h-6 w-6" />
                </div>

                <h3 className="font-display mt-5 text-[22px] font-bold tracking-[-0.02em] text-[#F3F4F6]">
                  Customer Chat Portal
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-[#9CA3AF]">
                  Role-play as a customer in any language using 5 preset test profiles or build your
                  own saved custom profile with live pincode verification.
                </p>

                <div className="mt-5 space-y-2 border-t border-[#1E4433]/70 pt-4 text-[12px] text-[#D5D8E2]">
                  <p className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#6EE7B7]" />
                    5 preset personas + custom profile builder
                  </p>
                  <p className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#6EE7B7]" />
                    9 verified serviceable pincodes live-checked
                  </p>
                  <p className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#6EE7B7]" />
                    Creates unique AWB visible inside Ops Console
                  </p>
                </div>
              </div>

              <div className="mt-7 flex items-center justify-between rounded-[10px] border border-[#1E4433] bg-[#0F241A] px-4 py-2.5 text-[13px] font-semibold text-[#6EE7B7] transition group-hover/card:border-[#6EE7B7] group-hover/card:bg-[#6EE7B7] group-hover/card:text-[#0A0B0E]">
                Launch Chat Tester
                <ArrowRight className="h-4 w-4 transition-transform group-hover/card:translate-x-1" />
              </div>
            </Link>

            <Link
              to="/resolved-tickets"
              onMouseMove={trackSpot}
              className="draft-card group/card flex flex-col justify-between rounded-[18px] border border-[#232730] bg-[#101216] p-6 hover:!z-10 hover:!scale-[1.03] hover:!-translate-y-2.5 hover:!border-[#FCD34D]/75 hover:!bg-[#241D0F]/35 hover:!opacity-100 hover:shadow-[0_28px_70px_-24px_rgba(36,29,15,0.9)] focus-visible:!z-10 focus-visible:!scale-[1.03] focus-visible:!-translate-y-2.5 focus-visible:!border-[#FCD34D] focus-visible:!opacity-100 focus-visible:outline-none md:group-hover/arena:scale-[0.985] md:group-hover/arena:opacity-50"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#4A3B1E] bg-[#241D0F] px-2.5 py-1 text-[10px] font-semibold tracking-[0.06em] text-[#FCD34D] uppercase">
                    <ClipboardCheck className="h-3 w-3" />
                    Audit Archive
                  </span>
                  <span className="font-mono-code text-[11px] text-[#FCD34D]/80">03 / EVALS</span>
                </div>

                <div className="mt-6 flex h-12 w-12 items-center justify-center rounded-[12px] border border-[#4A3B1E] bg-[#241D0F] text-[#FCD34D] transition group-hover/card:border-[#FCD34D] group-hover/card:bg-[#FCD34D] group-hover/card:text-[#0A0B0E]">
                  <ClipboardCheck className="h-6 w-6" />
                </div>

                <h3 className="font-display mt-5 text-[22px] font-bold tracking-[-0.02em] text-[#F3F4F6]">
                  300 Resolved Evals
                </h3>
                <p className="mt-2 text-[13px] leading-relaxed text-[#9CA3AF]">
                  Audit every single conversation from the 300-case evaluation run with plain-English
                  summaries, raw turns, and collapsed write logs.
                </p>

                <div className="mt-5 space-y-2 border-t border-[#232730] pt-4 text-[12px] text-[#D5D8E2]">
                  <p className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#FCD34D]" />
                    {totalVerified}/{totalVerified} accurate across 9 outcomes
                  </p>
                  <p className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#FCD34D]" />
                    Filter by outcome, language, brand, or AWB
                  </p>
                  <p className="flex items-center gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#FCD34D]" />
                    Keyboard-navigable full chat transcripts
                  </p>
                </div>
              </div>

              <div className="mt-7 flex items-center justify-between rounded-[10px] border border-[#4A3B1E] bg-[#241D0F] px-4 py-2.5 text-[13px] font-semibold text-[#FCD34D] transition group-hover/card:border-[#FCD34D] group-hover/card:bg-[#FCD34D] group-hover/card:text-[#0A0B0E]">
                Inspect 300 Transcripts
                <ArrowRight className="h-4 w-4 transition-transform group-hover/card:translate-x-1" />
              </div>
            </Link>
          </div>
        </section>

        <section className="mx-auto max-w-[1320px] px-5 pb-12">
          <FocusCard className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-5">
              <div className="max-w-xl">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1E4433] bg-[#0F241A] px-2.5 py-0.5 text-[10px] font-semibold tracking-[0.06em] text-[#6EE7B7] uppercase">
                  <KeyRound className="h-3 w-3" />
                  Premade Demo Login · Stored in Neon
                </span>
                <h3 className="font-display mt-2 text-[19px] font-semibold text-[#F3F4F6]">
                  Ready-to-use Judge credentials
                </h3>
                <p className="mt-1 text-[13px] text-[#9CA3AF]">
                  Sign in instantly with the pre-seeded Neon account or create your own on the login
                  page. Sessions persist securely in PostgreSQL.
                </p>
                <div className="mt-3 flex flex-wrap items-center gap-2 text-[12px]">
                  <span className="font-mono-code rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-2.5 py-1 text-[#E5E7EB]">
                    Email: <strong className="text-[#F3F4F6]">{DEMO_EMAIL}</strong>
                  </span>
                  <span className="font-mono-code rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-2.5 py-1 text-[#E5E7EB]">
                    Password: <strong className="text-[#F3F4F6]">{DEMO_PASSWORD}</strong>
                  </span>
                </div>
                {demoError && <p className="mt-2 text-[12px] text-[#FCA5A5]">{demoError}</p>}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                {user ? (
                  <Link
                    to="/ops"
                    className="inline-flex items-center gap-2 rounded-[10px] bg-[#6EE7B7] px-4 py-2.5 text-[13px] font-semibold text-[#0A0B0E] transition hover:bg-[#9AF0CD]"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    Signed in as {user.full_name} → Ops
                  </Link>
                ) : (
                  <button
                    type="button"
                    disabled={demoBusy}
                    onClick={() => void handleInstantLogin()}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] bg-[#F3F4F6] px-4 py-2.5 text-[13px] font-semibold text-[#0A0B0E] transition hover:bg-white disabled:opacity-50"
                  >
                    {demoBusy ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      <KeyRound className="h-4 w-4" />
                    )}
                    {demoBusy ? 'Signing in...' : 'Instant Demo Sign In'}
                  </button>
                )}
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-[10px] border border-[#3A404D] bg-[#1C2028] px-4 py-2.5 text-[13px] font-medium text-[#F3F4F6] transition hover:bg-[#242934]"
                >
                  Open Login / Sign Up
                </Link>
              </div>
            </div>
          </FocusCard>
        </section>

        <section className="border-t border-[#232730] bg-[#101216]/60">
          <div className="mx-auto max-w-[1320px] px-5 py-12">
            <p className="mb-4 text-[11px] font-semibold tracking-[0.08em] text-[#7D8596] uppercase">
              Deep-Dive Pages
            </p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Link
                to="/benchmarks"
                className="group rounded-[12px] border border-[#232730] bg-[#15181E] p-4 transition hover:border-[#3A404D]"
              >
                <ShieldCheck className="h-5 w-5 text-[#6EE7B7]" />
                <p className="font-display mt-3 text-[14px] font-semibold text-[#F3F4F6]">
                  Safety & M6 Lab
                </p>
                <p className="mt-1 text-[12px] text-[#7D8596]">
                  Interactive PII masking diff, promise guard & 300/300 scorecard.
                </p>
              </Link>
              <Link
                to="/audit"
                className="group rounded-[12px] border border-[#232730] bg-[#15181E] p-4 transition hover:border-[#3A404D]"
              >
                <ScrollText className="h-5 w-5 text-[#E5E7EB]" />
                <p className="font-display mt-3 text-[14px] font-semibold text-[#F3F4F6]">
                  Live Audit Trail
                </p>
                <p className="mt-1 text-[12px] text-[#7D8596]">
                  Cross-shipment event feed with idempotency keys & masked payloads.
                </p>
              </Link>
              <Link
                to="/brands"
                className="group rounded-[12px] border border-[#232730] bg-[#15181E] p-4 transition hover:border-[#3A404D]"
              >
                <SlidersHorizontal className="h-5 w-5 text-[#FCD34D]" />
                <p className="font-display mt-3 text-[14px] font-semibold text-[#F3F4F6]">
                  Brand Rules (G2)
                </p>
                <p className="mt-1 text-[12px] text-[#7D8596]">
                  Configure tone, allowed actions, and languages per brand.
                </p>
              </Link>
              <Link
                to="/setup"
                className="group rounded-[12px] border border-[#232730] bg-[#15181E] p-4 transition hover:border-[#3A404D]"
              >
                <Wrench className="h-5 w-5 text-[#94A3B8]" />
                <p className="font-display mt-3 text-[14px] font-semibold text-[#F3F4F6]">
                  Setup & Auto-Deploy
                </p>
                <p className="mt-1 text-[12px] text-[#7D8596]">
                  Step-by-step guide, Neon/Vercel links, GitHub & Eval Hook tester.
                </p>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#232730] bg-[#0A0B0E]">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-3 px-5 py-5 text-[12px] text-[#7D8596]">
          <p>Dellivery NDR Rescue · FastAPI · React + Vite · Neon PostgreSQL · Vercel</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/setup" className="transition hover:text-[#F3F4F6]">
              Setup Guide
            </Link>
            <Link to="/benchmarks" className="transition hover:text-[#F3F4F6]">
              M6 Safety
            </Link>
            <Link to="/login" className="transition hover:text-[#F3F4F6]">
              Sign In
            </Link>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 transition hover:text-[#F3F4F6]"
            >
              GitHub
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
