import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { fetchResolvedTickets, previewSafety } from '../api'
import { useLanguage } from '../context/useLanguage'
import { UI_STRINGS } from '../i18n'
import { getLanguageLabel, getStatusDisplay } from '../labels'
import type {
  ResolvedTicketListItem,
  ResolvedTicketSummary,
  SafetyPreviewResponse,
} from '../types'

function renderMaskedHighlighted(text: string) {
  const parts = text.split(/(\[PHONE\]|\[EMAIL\]|\[ID\]|Bearer \[REDACTED\])/g)
  return parts.map((part, idx) =>
    part === '[PHONE]' ||
    part === '[EMAIL]' ||
    part === '[ID]' ||
    part === 'Bearer [REDACTED]' ? (
      <span
        key={idx}
        className="font-mono-code mx-0.5 inline-block rounded border border-[#FECDCA] bg-[#FEF3F2] px-1.5 py-0.5 text-[11px] font-semibold text-[#B42318]"
      >
        {part}
      </span>
    ) : (
      <span key={idx}>{part}</span>
    ),
  )
}

export default function BenchmarksPage() {
  const { language } = useLanguage()
  const strings = UI_STRINGS[language]
  const t = strings.guardrails
  const common = strings.common

  const [summary, setSummary] = useState<ResolvedTicketSummary | null>(null)
  const [tickets, setTickets] = useState<ResolvedTicketListItem[]>([])
  const [inputText, setInputText] = useState<string>(UI_STRINGS.en.guardrails.presets[0].text)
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
    void runPreview(UI_STRINGS.en.guardrails.presets[0].text)
  }, [])

  const exampleForAction = (action: string | null) =>
    action ? tickets.find((item) => item.action === action)?.conversation_id ?? null : null

  const actionEntries = summary
    ? Object.entries(summary.by_action).sort((a, b) => b[1].total - a[1].total)
    : []
  const languageEntries = summary
    ? Object.entries(summary.by_language).sort((a, b) => b[1].total - a[1].total)
    : []
  const brandEntries = summary
    ? Object.entries(summary.by_brand).sort((a, b) => b[1].total - a[1].total)
    : []

  const totalCount = summary?.total ?? 300
  const maxActionCount = Math.max(1, ...actionEntries.map(([, s]) => s.total))
  const rtoValueSaved = (summary?.rescued_count ?? 183) * 175
  const totalCost = summary?.total_cost_inr ?? 15.57

  return (
    <div className="page-enter space-y-6">
      <section className="rounded-lg border border-[#E5E5E0] bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E5E0] pb-4">
          <div>
            <h2 className="font-display text-[17px] font-bold text-[#111113]">
              {t.inspectorTitle}
            </h2>
            <p className="mt-0.5 text-[12px] text-[#52525B]">{t.inspectorSubtitle}</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {t.presets.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setInputText(preset.text)
                  void runPreview(preset.text)
                }}
                className="cursor-pointer rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-2.5 py-1 text-[11px] font-medium text-[#3F3F46] transition hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault()
            void runPreview(inputText)
          }}
          className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-start"
        >
          <label htmlFor="safety-preview-input" className="sr-only">
            {t.inputAria}
          </label>
          <textarea
            id="safety-preview-input"
            name="safety_text"
            rows={2}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={t.inputPlaceholder}
            className="min-w-0 flex-1 resize-y rounded-md border border-[#E5E5E0] bg-white px-3 py-2 text-[13px] text-[#111113] placeholder-[#A1A1AA] focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#DBEAFE] focus:outline-none"
          />
          <button
            type="submit"
            disabled={busy || !inputText.trim()}
            className="h-10 shrink-0 cursor-pointer rounded-md bg-[#1D4ED8] px-4 text-[13px] font-semibold whitespace-nowrap text-white transition hover:bg-[#1E40AF] disabled:opacity-50"
          >
            {busy ? common.checking : t.runMasking}
          </button>
        </form>

        {preview && (
          <div className="mt-4 space-y-3">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-md border border-[#E5E5E0] bg-white p-3.5">
                <p className="font-mono-code mb-1.5 text-[10px] font-semibold tracking-[0.06em] text-[#71717A] uppercase">
                  {t.originalInput}
                </p>
                <p className="text-[13px] leading-relaxed whitespace-pre-wrap text-[#111113]">
                  {preview.original}
                </p>
              </div>
              <div className="rounded-md border border-[#E5E5E0] bg-[#F7F7F5] p-3.5">
                <p className="font-mono-code mb-1.5 text-[10px] font-semibold tracking-[0.06em] text-[#1D4ED8] uppercase">
                  {t.maskedOutput}
                </p>
                <p className="text-[13px] leading-relaxed whitespace-pre-wrap text-[#111113]">
                  {renderMaskedHighlighted(preview.masked)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span
                className={`rounded-md border px-2 py-0.5 font-medium ${
                  preview.pii_detected
                    ? 'border-[#ABEFC6] bg-[#ECFDF3] text-[#067647]'
                    : 'border-[#E4E4E7] bg-[#F4F4F5] text-[#3F3F46]'
                }`}
              >
                {t.redactedLabel}:{' '}
                {preview.redactions.length > 0 ? preview.redactions.join(', ') : common.none}
              </span>
              <span
                className={`rounded-md border px-2 py-0.5 font-medium ${
                  preview.opt_out_triggered
                    ? 'border-[#FECDCA] bg-[#FEF3F2] text-[#B42318]'
                    : 'border-[#E4E4E7] bg-[#F4F4F5] text-[#3F3F46]'
                }`}
              >
                {t.stopOptOutLabel}: {preview.opt_out_triggered ? t.triggered : t.clearStatus}
              </span>
              <span
                className={`rounded-md border px-2 py-0.5 font-medium ${
                  preview.prohibited_promise
                    ? 'border-[#FEDF89] bg-[#FFFAEB] text-[#B54708]'
                    : 'border-[#E4E4E7] bg-[#F4F4F5] text-[#3F3F46]'
                }`}
              >
                {t.promiseGuardLabel}: {preview.prohibited_promise ? t.blocked : t.clearStatus}
              </span>
              <span className="rounded-md border border-[#E4E4E7] bg-[#F4F4F5] px-2 py-0.5 font-medium text-[#3F3F46]">
                {t.languageLabel}: {getLanguageLabel(preview.detected_language, language)}
              </span>
            </div>
          </div>
        )}
      </section>

      {summary && (
        <div className="overflow-hidden rounded-lg border border-[#E5E5E0] bg-white">
          <div className="grid grid-cols-2 divide-y divide-[#E5E5E0] lg:grid-cols-4 lg:divide-x lg:divide-y-0">
            <div className="px-5 py-4">
              <p className="font-mono-code text-[10px] font-semibold tracking-[0.06em] text-[#71717A] uppercase">
                {t.outcomeAccuracy}
              </p>
              <p className="font-mono-code mt-1 text-[22px] font-semibold text-[#067647]">
                {summary.passed}/{summary.total}
              </p>
              <p className="text-[11px] text-[#52525B]">{t.passRate(summary.accuracy_pct)}</p>
            </div>
            <div className="px-5 py-4">
              <p className="font-mono-code text-[10px] font-semibold tracking-[0.06em] text-[#71717A] uppercase">
                {t.rtoValueSaved}
              </p>
              <p className="font-mono-code mt-1 text-[22px] font-semibold text-[#111113]">
                ₹{rtoValueSaved.toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] text-[#52525B]">
                {t.rescuedTimesAvg(summary.rescued_count)}
              </p>
            </div>
            <div className="px-5 py-4">
              <p className="font-mono-code text-[10px] font-semibold tracking-[0.06em] text-[#71717A] uppercase">
                {t.totalAiSpend}
              </p>
              <p className="font-mono-code mt-1 text-[22px] font-semibold text-[#111113]">
                ₹{totalCost.toFixed(2)}
              </p>
              <p className="text-[11px] text-[#52525B]">
                {t.perRescue(summary.cost_per_rescued_inr.toFixed(4))}
              </p>
            </div>
            <div className="px-5 py-4">
              <p className="font-mono-code text-[10px] font-semibold tracking-[0.06em] text-[#71717A] uppercase">
                {t.costEfficiency}
              </p>
              <p className="font-mono-code mt-1 text-[22px] font-semibold text-[#1D4ED8]">
                {Math.round(rtoValueSaved / Math.max(totalCost, 0.01))}×
              </p>
              <p className="text-[11px] text-[#52525B]">{t.returnOnSpend}</p>
            </div>
          </div>
        </div>
      )}

      <section className="overflow-hidden rounded-lg border border-[#E5E5E0] bg-white">
        <div className="flex items-center justify-between border-b border-[#E5E5E0] bg-[#F7F7F5] px-5 py-3">
          <h3 className="font-display text-[14px] font-semibold text-[#111113]">
            {t.policyMatrixTitle}
          </h3>
          <Link
            to="/resolved-tickets"
            className="text-[12px] font-medium text-[#1D4ED8] hover:underline"
          >
            {t.viewAllTickets}
          </Link>
        </div>
        <div className="grid divide-y divide-[#E5E5E0] md:grid-cols-2 md:divide-x">
          {t.policies.map((item) => {
            const sampleId = exampleForAction(item.action)
            return (
              <div key={item.rule} className="flex flex-col justify-between gap-2 px-5 py-4">
                <div>
                  <p className="text-[13px] font-semibold text-[#111113]">{item.rule}</p>
                  <p className="mt-1 text-[12px] leading-relaxed text-[#52525B]">{item.behavior}</p>
                </div>
                {sampleId && (
                  <Link
                    to={`/resolved-tickets/${encodeURIComponent(sampleId)}`}
                    className="inline-flex w-fit items-center gap-1 text-[12px] font-medium text-[#1D4ED8] hover:underline"
                  >
                    {t.inspectSample}
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                )}
              </div>
            )
          })}
        </div>
      </section>

      {summary && (
        <section className="grid gap-5 lg:grid-cols-12">
          <div className="rounded-lg border border-[#E5E5E0] bg-white p-5 lg:col-span-7">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-[14px] font-semibold text-[#111113]">
                {t.volumeByOutcome}
              </h3>
              <span className="font-mono-code text-[11px] text-[#71717A]">
                {t.totalCases(totalCount)}
              </span>
            </div>
            <div className="space-y-3">
              {actionEntries.map(([action, stat]) => {
                const display = getStatusDisplay(action, language)
                const widthPct = Math.round((stat.total / maxActionCount) * 100)
                return (
                  <div key={action}>
                    <div className="flex items-center justify-between gap-2 text-[12px]">
                      <span className="font-medium text-[#111113]">{display.label}</span>
                      <span className="font-mono-code flex shrink-0 items-center gap-2 text-[11px] text-[#52525B]">
                        <span>{t.casesCount(stat.total)}</span>
                        <span className="rounded border border-[#ABEFC6] bg-[#ECFDF3] px-1.5 py-0.5 text-[10px] font-medium text-[#067647]">
                          {t.passPct(stat.pct)}
                        </span>
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 overflow-hidden rounded-sm bg-[#F2F2EE]">
                      <div
                        className="h-full rounded-sm bg-[#1D4ED8]"
                        style={{ width: `${Math.max(3, widthPct)}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-lg border border-[#E5E5E0] bg-white p-5">
              <h3 className="font-display mb-3 text-[14px] font-semibold text-[#111113]">
                {t.byLanguage}
              </h3>
              <div className="space-y-2.5">
                {languageEntries.map(([lang, stat]) => {
                  const pct = totalCount > 0 ? Math.round((stat.total / totalCount) * 100) : 0
                  return (
                    <div key={lang}>
                      <div className="flex justify-between text-[12px]">
                        <span className="font-medium text-[#111113]">
                          {getLanguageLabel(lang, language)}
                        </span>
                        <span className="font-mono-code text-[11px] text-[#52525B]">
                          {stat.total} ({pct}%) · {t.passPct(stat.pct)}
                        </span>
                      </div>
                      <div className="mt-1 h-2 overflow-hidden rounded-sm bg-[#F2F2EE]">
                        <div
                          className="h-full rounded-sm bg-[#111113]"
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            <div className="rounded-lg border border-[#E5E5E0] bg-white p-5">
              <h3 className="font-display mb-3 text-[14px] font-semibold text-[#111113]">
                {t.byBrand}
              </h3>
              <div className="space-y-2.5">
                {brandEntries.map(([brand, stat]) => {
                  const pct = totalCount > 0 ? Math.round((stat.total / totalCount) * 100) : 0
                  return (
                    <div key={brand}>
                      <div className="flex justify-between text-[12px]">
                        <span className="font-medium text-[#111113]">{brand}</span>
                        <span className="font-mono-code text-[11px] text-[#52525B]">
                          {stat.total} ({pct}%) · {t.passPct(stat.pct)}
                        </span>
                      </div>
                      <div className="mt-1 h-2 overflow-hidden rounded-sm bg-[#F2F2EE]">
                        <div
                          className="h-full rounded-sm bg-[#52525B]"
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
