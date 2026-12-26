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
  ShieldCheck,
} from 'lucide-react'
import { fetchResolvedTicketDetail } from '../api'
import BrandAvatar from '../components/BrandAvatar'
import FocusCard from '../components/FocusCard'
import StatusPill from '../components/StatusPill'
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
      .catch((err) => setError(err instanceof Error ? err.message : 'Ticket not found'))
      .finally(() => setLoading(false))
  }, [ticketId])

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
        <div className="h-9 w-48 animate-pulse rounded-[8px] bg-[#15181E]" />
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="h-[520px] animate-pulse rounded-[14px] bg-[#15181E] lg:col-span-8" />
          <div className="h-[340px] animate-pulse rounded-[14px] bg-[#15181E] lg:col-span-4" />
        </div>
      </div>
    )
  }

  if (error || !ticket) {
    return (
      <div className="page-enter rounded-[14px] border border-[#232730] bg-[#101216] p-10 text-center">
        <p className="font-display text-[16px] font-semibold text-[#F3F4F6]">
          Conversation not found
        </p>
        <p className="mt-1 text-[13px] text-[#7D8596]">{error}</p>
        <Link
          to="/resolved-tickets"
          className="mt-5 inline-flex items-center gap-1.5 rounded-[8px] bg-[#F3F4F6] px-4 py-2 text-[13px] font-medium text-[#0A0B0E]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Resolved Tickets
        </Link>
      </div>
    )
  }

  const transcript = buildTranscriptItems(ticket)
  const outcomeDisplay = getStatusDisplay(ticket.action)

  return (
    <div key={ticket.conversation_id} className="page-enter space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/resolved-tickets"
          className="inline-flex items-center gap-2 rounded-[8px] border border-[#232730] bg-[#101216] px-3 py-1.5 text-[12px] font-medium text-[#E5E7EB] transition hover:border-[#3A404D] hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Resolved Tickets
          <kbd className="font-mono-code hidden rounded-[5px] border border-[#232730] bg-[#15181E] px-1.5 py-0.5 text-[10px] text-[#7D8596] sm:inline">
            Esc
          </kbd>
        </Link>

        <div className="flex items-center gap-2">
          {ticket.prev_id ? (
            <Link
              to={`/resolved-tickets/${encodeURIComponent(ticket.prev_id)}`}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#232730] bg-[#101216] px-3 py-1.5 text-[12px] font-medium text-[#E5E7EB] transition hover:border-[#3A404D] hover:text-white"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
              Previous
              <kbd className="font-mono-code hidden rounded-[5px] border border-[#232730] bg-[#15181E] px-1 py-0.5 text-[10px] text-[#7D8596] sm:inline">
                ←
              </kbd>
            </Link>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-[8px] border border-[#1E222A] px-3 py-1.5 text-[12px] text-[#4E5563]">
              <ChevronLeft className="h-3.5 w-3.5" />
              Previous
            </span>
          )}
          {ticket.next_id ? (
            <Link
              to={`/resolved-tickets/${encodeURIComponent(ticket.next_id)}`}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#232730] bg-[#101216] px-3 py-1.5 text-[12px] font-medium text-[#E5E7EB] transition hover:border-[#3A404D] hover:text-white"
            >
              Next
              <kbd className="font-mono-code hidden rounded-[5px] border border-[#232730] bg-[#15181E] px-1 py-0.5 text-[10px] text-[#7D8596] sm:inline">
                →
              </kbd>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-[8px] border border-[#1E222A] px-3 py-1.5 text-[12px] text-[#4E5563]">
              Next
              <ChevronRight className="h-3.5 w-3.5" />
            </span>
          )}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <section className="flex flex-col overflow-hidden rounded-[14px] border border-[#232730] bg-[#101216] lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#232730] bg-[#14171D] px-5 py-3.5">
            <div className="flex items-center gap-3">
              <div className="relative">
                <BrandAvatar brand={ticket.brand} size="lg" />
                <span className="absolute -right-0.5 -bottom-0.5 h-2.5 w-2.5 rounded-full border-2 border-[#14171D] bg-[#34D399]" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <p className="font-display text-[14px] font-semibold text-[#F3F4F6]">
                    {ticket.brand} Delivery Support
                  </p>
                  <BadgeCheck className="h-4 w-4 text-[#6EE7B7]" />
                </div>
                <p className="text-[11px] text-[#9CA3AF]">
                  Automated chat · {getLanguageLabel(ticket.language)} · AWB{' '}
                  <span className="font-mono-code text-[#E5E7EB]">{ticket.awb}</span>
                </p>
              </div>
            </div>
            <StatusPill status={ticket.action} />
          </div>

          <div className="chat-surface min-h-[480px] flex-1 space-y-3.5 overflow-y-auto px-5 py-6 sm:px-8">
            <div className="flex justify-center">
              <span className="rounded-full border border-[#232730] bg-[#14171D] px-3 py-1 text-[11px] text-[#9CA3AF]">
                Issue reported: {getReasonLabel(ticket.reason_code)}
              </span>
            </div>

            {transcript.map((item, idx) => {
              const delay = `${Math.min(idx * 45, 320)}ms`
              if (item.kind === 'system') {
                return (
                  <div
                    key={item.id}
                    style={{ animationDelay: delay }}
                    className="bubble-in flex justify-center py-1"
                  >
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#232730] bg-[#15181E] px-3.5 py-1 text-[11px] font-medium text-[#CBD5E1]">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#6EE7B7]" />
                      {item.text}
                    </span>
                  </div>
                )
              }

              const isCustomer = item.kind === 'customer'
              return (
                <div
                  key={item.id}
                  style={{ animationDelay: delay }}
                  className={`bubble-in flex ${isCustomer ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[82%] rounded-[14px] px-4 py-3 text-[14px] leading-relaxed ${
                      isCustomer
                        ? 'rounded-br-[4px] border border-[#1E4433] bg-[#10291F] text-[#ECFDF5]'
                        : 'rounded-bl-[4px] border border-[#232730] bg-[#181C24] text-[#E5E7EB]'
                    }`}
                  >
                    <div className="mb-1 flex items-center gap-2 text-[10px] font-semibold tracking-[0.06em] uppercase">
                      <span className={isCustomer ? 'text-[#6EE7B7]' : 'text-[#9CA3AF]'}>
                        {isCustomer ? 'Customer' : 'Delivery Assistant'}
                      </span>
                      {item.tag && (
                        <span className="rounded-[4px] border border-[#3A404D] bg-[#1C2028] px-1.5 py-0.5 text-[9px] text-[#E5E7EB]">
                          {item.tag}
                        </span>
                      )}
                    </div>
                    <p className="whitespace-pre-wrap">{item.text}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </section>

        <aside className="space-y-4 lg:col-span-4">
          <FocusCard className="p-5">
            <p className="text-[11px] font-semibold tracking-[0.06em] text-[#7D8596] uppercase">
              Ticket Summary
            </p>
            <h3 className="font-mono-code mt-2 text-[16px] font-medium text-[#F3F4F6]">
              {ticket.awb}
            </h3>
            <p className="mt-2.5 rounded-[10px] border border-[#232730] bg-[#0A0B0E] p-3 text-[13px] leading-relaxed text-[#E5E7EB]">
              {ticket.summary_line}
            </p>

            <div className="mt-4 divide-y divide-[#232730] text-[12px]">
              <div className="flex items-center justify-between py-2.5">
                <span className="inline-flex items-center gap-1.5 text-[#9CA3AF]">
                  <Package className="h-3.5 w-3.5" />
                  Brand
                </span>
                <span className="font-medium text-[#F3F4F6]">{ticket.brand}</span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-[#9CA3AF]">Original Issue</span>
                <span className="text-right font-medium text-[#E5E7EB]">
                  {getReasonLabel(ticket.reason_code)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="text-[#9CA3AF]">Outcome</span>
                <StatusPill status={ticket.action} customLabel={outcomeDisplay.label} />
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="inline-flex items-center gap-1.5 text-[#9CA3AF]">
                  <Globe className="h-3.5 w-3.5" />
                  Language
                </span>
                <span className="font-medium text-[#F3F4F6]">
                  {getLanguageLabel(ticket.language)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="inline-flex items-center gap-1.5 text-[#9CA3AF]">
                  <IndianRupee className="h-3.5 w-3.5" />
                  Estimated Cost
                </span>
                <span className="font-mono-code font-medium text-[#6EE7B7]">
                  ₹{ticket.cost_inr.toFixed(4)}
                </span>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <span className="inline-flex items-center gap-1.5 text-[#9CA3AF]">
                  <Clock className="h-3.5 w-3.5" />
                  Total Time
                </span>
                <span className="font-mono-code font-medium text-[#E5E7EB]">
                  {ticket.latency_sec.toFixed(2)}s
                </span>
              </div>
            </div>
          </FocusCard>

          <div className="overflow-hidden rounded-[14px] border border-[#232730] bg-[#101216]">
            <button
              type="button"
              onClick={() => setTechOpen((open) => !open)}
              className="flex w-full cursor-pointer items-center justify-between px-4 py-3 text-[12px] font-medium text-[#9CA3AF] transition hover:text-[#F3F4F6]"
            >
              <span>Technical details</span>
              <ChevronDown
                className={`h-4 w-4 transition-transform duration-200 ${techOpen ? 'rotate-180' : ''}`}
              />
            </button>
            {techOpen && (
              <div className="fade-in space-y-3 border-t border-[#232730] p-4 text-[11px] text-[#9CA3AF]">
                <div className="flex justify-between">
                  <span>Ticket ID</span>
                  <span className="font-mono-code text-[#E5E7EB]">{ticket.conversation_id}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tokens (in / out)</span>
                  <span className="font-mono-code text-[#E5E7EB]">
                    {ticket.input_tokens} / {ticket.output_tokens}
                  </span>
                </div>
                <div>
                  <p className="mb-1 text-[#7D8596]">Recorded Delivery System Updates</p>
                  <pre className="font-mono-code max-h-40 overflow-auto rounded-[8px] border border-[#232730] bg-[#0A0B0E] p-2.5 text-[10px] text-[#E5E7EB]">
                    {JSON.stringify(ticket.writes, null, 2)}
                  </pre>
                </div>
                <div>
                  <p className="mb-1 text-[#7D8596]">Expected Outcome</p>
                  <pre className="font-mono-code max-h-40 overflow-auto rounded-[8px] border border-[#232730] bg-[#0A0B0E] p-2.5 text-[10px] text-[#E5E7EB]">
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
