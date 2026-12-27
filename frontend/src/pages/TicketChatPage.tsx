import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  BadgeCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Globe,
  IndianRupee,
  Package,
} from 'lucide-react'
import { fetchResolvedTicketDetail } from '../api'
import BrandAvatar from '../components/BrandAvatar'
import StatusPill from '../components/StatusPill'
import { useLanguage } from '../context/useLanguage'
import { UI_STRINGS } from '../i18n'
import {
  buildTranscriptItems,
  getLanguageLabel,
  getReasonLabel,
  getStatusDisplay,
} from '../labels'
import type { ResolvedTicketDetail } from '../types'

export default function TicketChatPage() {
  const { ticketId } = useParams<{ ticketId: string }>()
  const navigate = useNavigate()
  const { language } = useLanguage()
  const strings = UI_STRINGS[language]
  const t = strings.tickets
  const common = strings.common

  const [ticket, setTicket] = useState<ResolvedTicketDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [techOpen, setTechOpen] = useState(false)

  useEffect(() => {
    if (!ticketId) return
    setLoading(true)
    setError(null)
    setTechOpen(false)
    void fetchResolvedTicketDetail(ticketId)
      .then(setTicket)
      .catch((err) => setError(err instanceof Error ? err.message : t.notFoundTitle))
      .finally(() => setLoading(false))
  }, [ticketId, t.notFoundTitle])

  useEffect(() => {
    if (!ticket) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        navigate('/resolved-tickets')
      } else if (event.key === 'ArrowLeft' && ticket.prev_id) {
        navigate(`/resolved-tickets/${encodeURIComponent(ticket.prev_id)}`)
      } else if (event.key === 'ArrowRight' && ticket.next_id) {
        navigate(`/resolved-tickets/${encodeURIComponent(ticket.next_id)}`)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [navigate, ticket])

  if (loading) {
    return (
      <div className="page-enter space-y-4">
        <div className="h-9 w-48 animate-pulse rounded-md bg-white" />
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="h-[520px] animate-pulse rounded-lg border border-[#E5E5E0] bg-white lg:col-span-8" />
          <div className="h-[320px] animate-pulse rounded-lg border border-[#E5E5E0] bg-white lg:col-span-4" />
        </div>
      </div>
    )
  }

  if (error || !ticket) {
    return (
      <div className="page-enter rounded-lg border border-[#E5E5E0] bg-white p-10 text-center">
        <p className="font-display text-[16px] font-semibold text-[#111113]">{t.notFoundTitle}</p>
        <p className="mt-1 text-[13px] text-[#71717A]">{error}</p>
        <Link
          to="/resolved-tickets"
          className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-[#1D4ED8] px-4 py-2 text-[12px] font-medium text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t.backToTickets}
        </Link>
      </div>
    )
  }

  const transcript = buildTranscriptItems(ticket, language)
  const outcomeDisplay = getStatusDisplay(ticket.action, language)

  return (
    <div key={ticket.conversation_id} className="page-enter space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link
          to="/resolved-tickets"
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#E5E5E0] bg-white px-3 text-[12px] font-medium text-[#111113] hover:bg-[#F7F7F5]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t.allResolvedTickets}
        </Link>

        <div className="flex items-center gap-1.5">
          {ticket.prev_id ? (
            <Link
              to={`/resolved-tickets/${encodeURIComponent(ticket.prev_id)}`}
              className="inline-flex h-8 items-center gap-1 rounded-md border border-[#E5E5E0] bg-white px-3 text-[12px] font-medium text-[#111113] hover:bg-[#F7F7F5]"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              {common.previous}
            </Link>
          ) : (
            <span className="inline-flex h-8 items-center gap-1 rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-3 text-[12px] text-[#A1A1AA]">
              <ChevronLeft className="h-3.5 w-3.5" />
              {common.previous}
            </span>
          )}
          {ticket.next_id ? (
            <Link
              to={`/resolved-tickets/${encodeURIComponent(ticket.next_id)}`}
              className="inline-flex h-8 items-center gap-1 rounded-md border border-[#E5E5E0] bg-white px-3 text-[12px] font-medium text-[#111113] hover:bg-[#F7F7F5]"
            >
              {common.next}
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <span className="inline-flex h-8 items-center gap-1 rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-3 text-[12px] text-[#A1A1AA]">
              {common.next}
              <ChevronRight className="h-3.5 w-3.5" />
            </span>
          )}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <section className="flex flex-col overflow-hidden rounded-lg border border-[#E5E5E0] bg-white lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E5E0] bg-[#075E54] px-5 py-3 text-white">
            <div className="flex items-center gap-3">
              <BrandAvatar brand={ticket.brand} size="md" />
              <div>
                <div className="flex items-center gap-1">
                  <p className="font-display text-[14px] font-semibold">
                    {ticket.brand} {t.supportSuffix}
                  </p>
                  <BadgeCheck className="h-3.5 w-3.5 text-[#86EFAC]" />
                </div>
                <p className="font-mono-code text-[11px] text-white/80">
                  {ticket.awb} · {getLanguageLabel(ticket.language, language)}
                </p>
              </div>
            </div>
            <StatusPill status={ticket.action} />
          </div>

          <div className="whatsapp-canvas min-h-[460px] flex-1 space-y-3 overflow-y-auto px-5 py-5">
            <div className="flex justify-center">
              <span className="rounded-md bg-[#FFF5C2] px-3 py-1 text-[11px] font-medium text-[#52525B]">
                {t.issueReported}: {getReasonLabel(ticket.reason_code, language)}
              </span>
            </div>

            {transcript.map((item) => {
              if (item.kind === 'system') {
                return (
                  <div key={item.id} className="flex justify-center py-0.5">
                    <span className="rounded-md border border-[#E5E5E0] bg-white px-3 py-1 text-[11px] font-medium text-[#3F3F46]">
                      {item.text}
                    </span>
                  </div>
                )
              }

              const isCustomer = item.kind === 'customer'
              return (
                <div
                  key={item.id}
                  className={`bubble-in flex ${isCustomer ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[82%] rounded-lg px-3.5 py-2.5 text-[13.5px] leading-snug shadow-2xs ${
                      isCustomer
                        ? 'rounded-tr-none border border-[#C6E8BF] bg-[#D9FDD3] text-[#111113]'
                        : 'rounded-tl-none border border-[#E5E5E0] bg-white text-[#111113]'
                    }`}
                  >
                    <p className="mb-0.5 text-[10px] font-semibold tracking-[0.04em] text-[#71717A] uppercase">
                      {isCustomer ? t.customerLabel : t.assistantLabel}
                      {item.tag ? ` · ${item.tag}` : ''}
                    </p>
                    <p className="whitespace-pre-wrap">{item.text}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        <aside className="space-y-4 lg:col-span-4">
          <div className="rounded-lg border border-[#E5E5E0] bg-white p-5">
            <p className="font-mono-code text-[10px] font-semibold tracking-[0.08em] text-[#71717A] uppercase">
              {t.ticketSummary}
            </p>
            <h3 className="font-mono-code mt-1.5 text-[16px] font-semibold text-[#111113]">
              {ticket.awb}
            </h3>
            <p className="mt-2.5 rounded-md border border-[#E5E5E0] bg-[#F7F7F5] p-3 text-[13px] leading-relaxed text-[#111113]">
              {ticket.summary_line}
            </p>

            <div className="mt-4 divide-y divide-[#E5E5E0] text-[12px]">
              <div className="flex items-center justify-between py-2.5">
                <span className="inline-flex items-center gap-1.5 text-[#52525B]">
                  <Package className="h-3.5 w-3.5" />
                  {t.brand}
                </span>
                <span className="font-medium text-[#111113]">{ticket.brand}</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-[#52525B]">{t.originalIssue}</span>
                <span className="text-right font-medium text-[#111113]">
                  {getReasonLabel(ticket.reason_code, language)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-[#52525B]">{t.outcome}</span>
                <StatusPill status={ticket.action} customLabel={outcomeDisplay.label} />
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="inline-flex items-center gap-1.5 text-[#52525B]">
                  <Globe className="h-3.5 w-3.5" />
                  {t.language}
                </span>
                <span className="font-medium text-[#111113]">
                  {getLanguageLabel(ticket.language, language)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="inline-flex items-center gap-1.5 text-[#52525B]">
                  <IndianRupee className="h-3.5 w-3.5" />
                  {t.estimatedCost}
                </span>
                <span className="font-mono-code font-semibold text-[#067647]">
                  ₹{ticket.cost_inr.toFixed(4)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="inline-flex items-center gap-1.5 text-[#52525B]">
                  <Clock className="h-3.5 w-3.5" />
                  {t.totalTime}
                </span>
                <span className="font-mono-code font-medium text-[#111113]">
                  {ticket.latency_sec.toFixed(2)}s
                </span>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-lg border border-[#E5E5E0] bg-white">
            <button
              type="button"
              onClick={() => setTechOpen((open) => !open)}
              className="flex w-full cursor-pointer items-center justify-between px-4 py-3 text-[12px] font-medium text-[#52525B] hover:text-[#111113]"
            >
              <span>{t.technicalDetails}</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform ${techOpen ? 'rotate-180' : ''}`}
              />
            </button>
            {techOpen && (
              <div className="fade-in space-y-3 border-t border-[#E5E5E0] bg-[#F7F7F5] p-4 text-[11px] text-[#52525B]">
                <div className="flex justify-between gap-2">
                  <span>{t.recordId}</span>
                  <span className="font-mono-code text-right break-all text-[#111113]">
                    {ticket.conversation_id}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>{t.tokensInOut}</span>
                  <span className="font-mono-code text-[#111113]">
                    {ticket.input_tokens} / {ticket.output_tokens}
                  </span>
                </div>
                <div>
                  <p className="mb-1 text-[#71717A]">{t.writeBackPayloads}</p>
                  <pre className="font-mono-code max-h-40 overflow-auto rounded-md border border-[#E5E5E0] bg-white p-2 text-[10px] text-[#111113]">
                    {JSON.stringify(ticket.writes, null, 2)}
                  </pre>
                </div>
                <div>
                  <p className="mb-1 text-[#71717A]">{t.expectedOutcome}</p>
                  <pre className="font-mono-code max-h-40 overflow-auto rounded-md border border-[#E5E5E0] bg-white p-2 text-[10px] text-[#111113]">
                    {JSON.stringify(ticket.gold, null, 2)}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
