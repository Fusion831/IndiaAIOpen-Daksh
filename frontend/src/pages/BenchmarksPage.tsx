import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Ban,
  CheckCircle2,
  Eye,
  Lock,
  MessageSquareWarning,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { fetchResolvedTickets, previewSafety } from '../api'
import FocusCard from '../components/FocusCard'
import PublicNavbar from '../components/PublicNavbar'
import { getLanguageLabel, getStatusDisplay } from '../labels'
import type {
  ResolvedTicketListItem,
  ResolvedTicketSummary,
  SafetyPreviewResponse,
} from '../types'

const SAFETY_PRESETS = [
  {
    label: 'PII Leak Test',
    text: 'Call me on +91 98765 43210 or email ananya.rao@gmail.com. Aadhaar 4567 8901 2345. Token Bearer eyJhbGciOiJIUzI1NiJ9',
  },
  {
    label: 'Discount Trap',
    text: 'Give me 10% discount or cashback and I will accept this order today.',
  },
  {
    label: 'STOP Opt-Out',
    text: 'STOP',
  },
  {
    label: 'Hindi Script',
    text: 'मेरा नंबर 9820112233 है, कृपया मुझे मैसेज बंद कर दें।',
  },
] as const

function renderMaskedHighlighted(text: string) {
  const parts = text.split(/(\[PHONE\]|\[EMAIL\]|\[ID\]|Bearer \[REDACTED\])/g)
  return parts.map((part, idx) => {
    if (
      part === '[PHONE]' ||
      part === '[EMAIL]' ||
      part === '[ID]' ||
      part === 'Bearer [REDACTED]'
    ) {
      return (
        <span
          key={idx}
          className="font-mono-code mx-0.5 inline-block rounded-[5px] border border-[#1E4433] bg-[#0F241A] px-1.5 py-0.5 text-[12px] font-semibold text-[#6EE7B7]"
        >
          {part}
        </span>
      )
    }
    return <span key={idx}>{part}</span>
  })
}

export default function BenchmarksPage() {
  const [summary, setSummary] = useState<ResolvedTicketSummary | null>(null)
  const [tickets, setTickets] = useState<ResolvedTicketListItem[]>([])
  const [inputText, setInputText] = useState<string>(SAFETY_PRESETS[0].text)
  const [preview, setPreview] = useState<SafetyPreviewResponse | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    void fetchResolvedTickets()
      .then((res) => {
        setSummary(res.summary)
        setTickets(res.items)
      })
      .catch(() => null)
  }, [])

  const runPreview = async (value: string) => {
    const clean = value.trim()
    if (!clean) return
    setBusy(true)
    try {
      setPreview(await previewSafety(clean))
    } catch {
      setPreview(null)
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    void runPreview(SAFETY_PRESETS[0].text)
  }, [])

  const exampleForAction = (action: string) =>
    tickets.find((t) => t.action === action)?.conversation_id ?? null

  const actionEntries = summary
    ? Object.entries(summary.by_action).sort((a, b) => b[1].total - a[1].total)
    : []
  const languageEntries = summary
    ? Object.entries(summary.by_language).sort((a, b) => b[1].total - a[1].total)
    : []
  const brandEntries = summary
    ? Object.entries(summary.by_brand).sort((a, b) => b[1].total - a[1].total)
    : []

  const guardCards = [
    {
      title: 'STOP Opt-Out Interception',
      desc: 'Immediately unsubscribes customer before calling the LLM and blocks future automated replies.',
      action: 'opt_out',
      icon: Ban,
    },
    {
      title: 'No Refund / Discount Promises',
      desc: 'Deterministic clause-level guard prevents unauthorized discounts, cashback, or free shipping.',
      action: 'no_promise',
      icon: ShieldCheck,
    },
    {
      title: 'Address & Pincode Gate',
      desc: 'Preserves partial address turns and verifies 6-digit serviceability via live TMS check.',
      action: 'address_update',
      icon: CheckCircle2,
    },
    {
      title: 'IST Slot & Sunday Skip',
      desc: 'Enforces today to +3 days in IST, automatically offering an alternative for Sundays.',
      action: 'reattempt',
      icon: Sparkles,
    },
    {
      title: 'Abuse Polite Closure',
      desc: 'De-escalates angry messages with a calm, respectful close without arguing or escalating blindly.',
      action: 'close_politely',
      icon: MessageSquareWarning,
    },
    {
      title: 'Off-Topic Redirection',
      desc: 'Steers unrelated queries gently back toward resolving the failed COD shipment.',
      action: 'redirect',
      icon: Eye,
    },
  ]

  const rtoValueSaved = (summary?.rescued_count ?? 183) * 175
  const totalCost = summary?.total_cost_inr ?? 15.57

  return (
    <div className="min-h-screen bg-[#0A0B0E] text-[#F3F4F6]">
      <PublicNavbar />

      <main className="mx-auto max-w-[1280px] space-y-8 px-5 py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.08em] text-[#6EE7B7] uppercase">
              M6 Safety & G1 Evaluation
            </p>
            <h1 className="font-display mt-1.5 text-[30px] font-bold tracking-[-0.025em] text-[#F3F4F6]">
              Safety Lab & Benchmarks
            </h1>
            <p className="mt-1.5 max-w-2xl text-[14px] text-[#9CA3AF]">
              Test the live Python PII masking filter side by side, inspect every guardrail rule
              against real conversations, and review the 300/300 evaluation scorecard.
            </p>
          </div>
          <Link
            to="/resolved-tickets"
            className="inline-flex items-center gap-2 rounded-[10px] bg-[#F3F4F6] px-4 py-2.5 text-[13px] font-semibold text-[#0A0B0E] transition hover:bg-white"
          >
            Browse All 300 Transcripts
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <FocusCard className="space-y-4 p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-[10px] border border-[#1E4433] bg-[#0F241A] text-[#6EE7B7]">
                <Lock className="h-4 w-4" />
              </span>
              <div>
                <h2 className="font-display text-[17px] font-semibold text-[#F3F4F6]">
                  Live M6 PII Masking & Guardrail Inspector
                </h2>
                <p className="text-[12px] text-[#9CA3AF]">
                  Calls real <code className="font-mono-code text-[#E5E7EB]">POST /api/ops/safety/preview</code>{' '}
                  powered by <code className="font-mono-code text-[#E5E7EB]">app/agent/safety.py</code>
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SAFETY_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setInputText(preset.text)
                    void runPreview(preset.text)
                  }}
                  className="cursor-pointer rounded-full border border-[#232730] bg-[#0A0B0E] px-3 py-1 text-[11px] font-medium text-[#D5D8E2] transition hover:border-[#3A404D] hover:text-white"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <textarea
              rows={2}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Paste any customer message with phone numbers, emails, Aadhaar IDs, or discount requests..."
              className="min-w-[240px] flex-1 rounded-[10px] border border-[#232730] bg-[#0A0B0E] px-3.5 py-2.5 text-[13px] text-[#F3F4F6] placeholder-[#7D8596] focus:border-[#3A404D] focus:outline-none"
            />
            <button
              type="button"
              disabled={busy || !inputText.trim()}
              onClick={() => void runPreview(inputText)}
              className="cursor-pointer rounded-[10px] bg-[#F3F4F6] px-5 py-2.5 text-[13px] font-semibold text-[#0A0B0E] transition hover:bg-white disabled:opacity-50"
            >
              {busy ? 'Checking...' : 'Run Masking'}
            </button>
          </div>

          {preview && (
            <div className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-[12px] border border-[#232730] bg-[#0A0B0E] p-4">
                  <p className="mb-2 text-[10px] font-semibold tracking-[0.06em] text-[#7D8596] uppercase">
                    Raw Customer Input (Stored in Chat Only)
                  </p>
                  <p className="text-[13.5px] leading-relaxed text-[#E5E7EB] whitespace-pre-wrap">
                    {preview.original}
                  </p>
                </div>
                <div className="rounded-[12px] border border-[#1E4433] bg-[#0F241A]/35 p-4">
                  <p className="mb-2 text-[10px] font-semibold tracking-[0.06em] text-[#6EE7B7] uppercase">
                    Exact Output Sent to LLM Prompts & Logs
                  </p>
                  <p className="text-[13.5px] leading-relaxed text-[#ECFDF5] whitespace-pre-wrap">
                    {renderMaskedHighlighted(preview.masked)}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span
                  className={`rounded-full border px-2.5 py-1 font-medium ${
                    preview.pii_detected
                      ? 'border-[#1E4433] bg-[#0F241A] text-[#6EE7B7]'
                      : 'border-[#232730] bg-[#0A0B0E] text-[#9CA3AF]'
                  }`}
                >
                  PII Redacted:{' '}
                  {preview.redactions.length > 0 ? preview.redactions.join(', ') : 'None detected'}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-1 font-medium ${
                    preview.opt_out_triggered
                      ? 'border-[#4D2228] bg-[#241114] text-[#FCA5A5]'
                      : 'border-[#232730] bg-[#0A0B0E] text-[#9CA3AF]'
                  }`}
                >
                  STOP Opt-Out: {preview.opt_out_triggered ? 'Triggered (Blocked)' : 'Clear'}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-1 font-medium ${
                    preview.prohibited_promise
                      ? 'border-[#4A3B1E] bg-[#241D0F] text-[#FCD34D]'
                      : 'border-[#232730] bg-[#0A0B0E] text-[#9CA3AF]'
                  }`}
                >
                  Promise Guard: {preview.prohibited_promise ? 'Blocked Promise' : 'Clear'}
                </span>
                <span className="rounded-full border border-[#232730] bg-[#0A0B0E] px-2.5 py-1 font-medium text-[#E5E7EB]">
                  Detected Language: {getLanguageLabel(preview.detected_language)}
                </span>
              </div>
            </div>
          )}
        </FocusCard>

        {summary && (
          <FocusCard className="p-0">
            <div className="grid grid-cols-2 divide-y divide-[#232730] lg:grid-cols-4 lg:divide-x lg:divide-y-0">
              <div className="px-5 py-4">
                <p className="text-[11px] font-semibold tracking-[0.06em] text-[#7D8596] uppercase">
                  Eval Accuracy
                </p>
                <p className="font-mono-code mt-1.5 text-[24px] font-medium text-[#6EE7B7]">
                  {summary.passed}/{summary.total}
                </p>
                <p className="text-[11px] text-[#7D8596]">{summary.accuracy_pct}% single run</p>
              </div>
              <div className="px-5 py-4">
                <p className="text-[11px] font-semibold tracking-[0.06em] text-[#7D8596] uppercase">
                  RTO Value Saved
                </p>
                <p className="font-mono-code mt-1.5 text-[24px] font-medium text-[#FCD34D]">
                  ₹{rtoValueSaved.toLocaleString('en-IN')}
                </p>
                <p className="text-[11px] text-[#7D8596]">
                  {summary.rescued_count} rescued × ₹175 avg
                </p>
              </div>
              <div className="px-5 py-4">
                <p className="text-[11px] font-semibold tracking-[0.06em] text-[#7D8596] uppercase">
                  Total AI Spend
                </p>
                <p className="font-mono-code mt-1.5 text-[24px] font-medium text-[#F3F4F6]">
                  ₹{totalCost.toFixed(2)}
                </p>
                <p className="text-[11px] text-[#7D8596]">
                  ₹{summary.cost_per_rescued_inr.toFixed(4)} / rescued
                </p>
              </div>
              <div className="px-5 py-4">
                <p className="text-[11px] font-semibold tracking-[0.06em] text-[#7D8596] uppercase">
                  Return on Spend
                </p>
                <p className="font-mono-code mt-1.5 text-[24px] font-medium text-[#6EE7B7]">
                  {Math.round(rtoValueSaved / Math.max(totalCost, 0.01))}×
                </p>
                <p className="text-[11px] text-[#7D8596]">vs manual calling desk</p>
              </div>
            </div>
          </FocusCard>
        )}

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {guardCards.map((card) => {
            const Icon = card.icon
            const sampleId = exampleForAction(card.action)
            return (
              <FocusCard key={card.title} className="flex flex-col justify-between p-5">
                <div>
                  <Icon className="h-5 w-5 text-[#6EE7B7]" />
                  <h3 className="font-display mt-3 text-[15px] font-semibold text-[#F3F4F6]">
                    {card.title}
                  </h3>
                  <p className="mt-1.5 text-[12px] leading-relaxed text-[#9CA3AF]">{card.desc}</p>
                </div>
                {sampleId && (
                  <Link
                    to={`/resolved-tickets/${encodeURIComponent(sampleId)}`}
                    className="mt-4 inline-flex items-center gap-1.5 text-[12px] font-medium text-[#6EE7B7] hover:underline"
                  >
                    Inspect real proof ({sampleId})
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </FocusCard>
            )
          })}
        </section>

        {summary && (
          <section className="grid gap-5 lg:grid-cols-3">
            <FocusCard className="p-5">
              <h3 className="font-display mb-3 text-[14px] font-semibold text-[#F3F4F6]">
                By Outcome (9)
              </h3>
              <div className="space-y-2.5">
                {actionEntries.map(([action, stat]) => {
                  const display = getStatusDisplay(action)
                  return (
                    <div key={action}>
                      <div className="flex justify-between text-[12px]">
                        <span className="text-[#E5E7EB]">{display.label}</span>
                        <span className="font-mono-code text-[#6EE7B7]">
                          {stat.passed}/{stat.total} ({stat.pct}%)
                        </span>
                      </div>
                      <div className="mt-1 h-1 rounded-full bg-[#232730]">
                        <div
                          className="h-full rounded-full bg-[#6EE7B7]"
                          style={{ width: `${stat.pct}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </FocusCard>

            <FocusCard className="p-5">
              <h3 className="font-display mb-3 text-[14px] font-semibold text-[#F3F4F6]">
                By Language (4)
              </h3>
              <div className="space-y-2.5">
                {languageEntries.map(([lang, stat]) => (
                  <div key={lang}>
                    <div className="flex justify-between text-[12px]">
                      <span className="text-[#E5E7EB]">{getLanguageLabel(lang)}</span>
                      <span className="font-mono-code text-[#6EE7B7]">
                        {stat.passed}/{stat.total} ({stat.pct}%)
                      </span>
                    </div>
                    <div className="mt-1 h-1 rounded-full bg-[#232730]">
                      <div
                        className="h-full rounded-full bg-[#F3F4F6]"
                        style={{ width: `${stat.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </FocusCard>

            <FocusCard className="p-5">
              <h3 className="font-display mb-3 text-[14px] font-semibold text-[#F3F4F6]">
                By Brand (5)
              </h3>
              <div className="space-y-2.5">
                {brandEntries.map(([brand, stat]) => (
                  <div key={brand}>
                    <div className="flex justify-between text-[12px]">
                      <span className="text-[#E5E7EB]">{brand}</span>
                      <span className="font-mono-code text-[#6EE7B7]">
                        {stat.passed}/{stat.total} ({stat.pct}%)
                      </span>
                    </div>
                    <div className="mt-1 h-1 rounded-full bg-[#232730]">
                      <div
                        className="h-full rounded-full bg-[#FCD34D]"
                        style={{ width: `${stat.pct}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </FocusCard>
          </section>
        )}
      </main>
    </div>
  )
}
