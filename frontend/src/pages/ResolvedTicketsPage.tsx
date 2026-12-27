import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowRight, ChevronDown, ChevronLeft, ChevronRight, Search, X } from 'lucide-react'
import { fetchResolvedTickets } from '../api'
import BrandAvatar from '../components/BrandAvatar'
import StatusPill from '../components/StatusPill'
import { useLanguage } from '../context/useLanguage'
import { UI_STRINGS } from '../i18n'
import { getLanguageLabel, getReasonLabel, getStatusDisplay } from '../labels'
import type {
  ResolvedTicketFacets,
  ResolvedTicketFilters,
  ResolvedTicketListItem,
  ResolvedTicketSummary,
} from '../types'

const PAGE_SIZE = 25

export default function ResolvedTicketsPage() {
  const navigate = useNavigate()
  const { language } = useLanguage()
  const strings = UI_STRINGS[language]
  const t = strings.tickets
  const common = strings.common

  const [items, setItems] = useState<ResolvedTicketListItem[]>([])
  const [totalFiltered, setTotalFiltered] = useState(0)
  const [summary, setSummary] = useState<ResolvedTicketSummary | null>(null)
  const [facets, setFacets] = useState<ResolvedTicketFacets>({
    actions: [],
    languages: [],
    brands: [],
  })
  const [filters, setFilters] = useState<ResolvedTicketFilters>({})
  const [page, setPage] = useState(1)
  const [showBreakdown, setShowBreakdown] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadTickets = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetchResolvedTickets(filters)
      setItems(res.items)
      setTotalFiltered(res.total)
      setSummary(res.summary)
      setFacets(res.facets)
      setPage(1)
    } catch (err) {
      setError(err instanceof Error ? err.message : t.loadError)
    } finally {
      setLoading(false)
    }
  }, [filters, t.loadError])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadTickets()
    }, 120)
    return () => window.clearTimeout(timer)
  }, [loadTickets])

  const hasFilters = Boolean(filters.search || filters.action || filters.language || filters.brand)
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const pageItems = items.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const outcomeEntries = summary
    ? Object.entries(summary.by_action).sort((a, b) => b[1].total - a[1].total)
    : []

  return (
    <div className="page-enter space-y-4">
      {summary && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E5E5E0] bg-white px-4 py-2.5">
          <div className="flex flex-wrap items-center divide-x divide-[#E5E5E0] text-[12px]">
            <div className="pr-4">
              <span className="text-[#71717A]">{t.total} </span>
              <span className="font-mono-code font-semibold text-[#111113]">{summary.total}</span>
            </div>
            <div className="px-4">
              <span className="text-[#71717A]">{t.accuracy} </span>
              <span className="font-mono-code font-semibold text-[#067647]">
                {summary.accuracy_pct}%
              </span>
            </div>
            <div className="px-4">
              <span className="text-[#71717A]">{t.rescued} </span>
              <span className="font-mono-code font-semibold text-[#111113]">
                {summary.rescued_count}
              </span>
            </div>
            <div className="pl-4">
              <span className="text-[#71717A]">{t.costPerRescue} </span>
              <span className="font-mono-code font-semibold text-[#111113]">
                ₹{summary.cost_per_rescued_inr.toFixed(3)}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowBreakdown((v) => !v)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-2.5 py-1 text-[11px] font-medium text-[#111113] hover:border-[#D4D4CE]"
          >
            {t.outcomeBreakdown}
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform ${showBreakdown ? 'rotate-180' : ''}`}
            />
          </button>
        </div>
      )}

      {showBreakdown && summary && (
        <div className="fade-in grid gap-2 rounded-lg border border-[#E5E5E0] bg-white p-4 sm:grid-cols-3 lg:grid-cols-5">
          {outcomeEntries.map(([action, stat]) => {
            const active = filters.action === action
            return (
              <button
                key={action}
                type="button"
                onClick={() =>
                  setFilters((f) => ({
                    ...f,
                    action: f.action === action ? undefined : action,
                  }))
                }
                className={`flex cursor-pointer items-center justify-between rounded-md border px-3 py-2 text-left text-[12px] transition ${
                  active
                    ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1E40AF]'
                    : 'border-[#E5E5E0] bg-[#F7F7F5] text-[#111113] hover:border-[#D4D4CE]'
                }`}
              >
                <span className="truncate font-medium">
                  {getStatusDisplay(action, language).label}
                </span>
                <span className="font-mono-code ml-2 font-semibold">{stat.total}</span>
              </button>
            )
          })}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-[#E5E5E0] bg-white p-3">
        <div className="relative min-w-[220px] flex-1">
          <label htmlFor="tickets-search" className="sr-only">
            {t.searchAria}
          </label>
          <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]" />
          <input
            id="tickets-search"
            name="search"
            type="text"
            value={filters.search ?? ''}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value || undefined }))}
            placeholder={t.searchPlaceholder}
            className="h-8 w-full rounded-md border border-[#E5E5E0] bg-white pr-3 pl-8 text-[12px] text-[#111113] placeholder-[#A1A1AA] focus:border-[#1D4ED8] focus:outline-none"
          />
        </div>

        <label htmlFor="tickets-outcome" className="sr-only">
          {t.filterOutcomeAria}
        </label>
        <select
          id="tickets-outcome"
          name="action"
          value={filters.action ?? ''}
          onChange={(e) => setFilters((f) => ({ ...f, action: e.target.value || undefined }))}
          className="h-8 rounded-md border border-[#E5E5E0] bg-white px-2.5 text-[12px] text-[#111113] focus:border-[#1D4ED8] focus:outline-none"
        >
          <option value="">{t.allOutcomes}</option>
          {facets.actions.map((a) => (
            <option key={a} value={a}>
              {getStatusDisplay(a, language).label}
            </option>
          ))}
        </select>

        <label htmlFor="tickets-lang" className="sr-only">
          {t.filterLangAria}
        </label>
        <select
          id="tickets-lang"
          name="language"
          value={filters.language ?? ''}
          onChange={(e) => setFilters((f) => ({ ...f, language: e.target.value || undefined }))}
          className="h-8 rounded-md border border-[#E5E5E0] bg-white px-2.5 text-[12px] text-[#111113] focus:border-[#1D4ED8] focus:outline-none"
        >
          <option value="">{t.allLanguages}</option>
          {facets.languages.map((l) => (
            <option key={l} value={l}>
              {getLanguageLabel(l, language)}
            </option>
          ))}
        </select>

        <label htmlFor="tickets-brand" className="sr-only">
          {t.filterBrandAria}
        </label>
        <select
          id="tickets-brand"
          name="brand"
          value={filters.brand ?? ''}
          onChange={(e) => setFilters((f) => ({ ...f, brand: e.target.value || undefined }))}
          className="h-8 rounded-md border border-[#E5E5E0] bg-white px-2.5 text-[12px] text-[#111113] focus:border-[#1D4ED8] focus:outline-none"
        >
          <option value="">{t.allBrands}</option>
          {facets.brands.map((b) => (
            <option key={b} value={b}>
              {b}
            </option>
          ))}
        </select>

        {hasFilters && (
          <button
            type="button"
            onClick={() => setFilters({})}
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-2.5 text-[12px] text-[#52525B] hover:text-[#111113]"
          >
            <X className="h-3.5 w-3.5" />
            {common.clear}
          </button>
        )}

        <span className="font-mono-code ml-auto text-[11px] text-[#71717A]">
          {t.matchingCount(totalFiltered)}
        </span>
      </div>

      {error && (
        <div className="rounded-md border border-[#FECDCA] bg-[#FEF3F2] px-4 py-2.5 text-[12px] text-[#B42318]">
          {error}
        </div>
      )}

      {loading && items.length === 0 ? (
        <div className="space-y-1.5">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div key={idx} className="h-12 animate-pulse rounded-md border border-[#E5E5E0] bg-white" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-[#D4D4CE] bg-white px-6 py-12 text-center">
          <p className="text-[13px] font-medium text-[#111113]">{t.noMatch}</p>
        </div>
      ) : (
        <section className="overflow-hidden rounded-lg border border-[#E5E5E0] bg-white">
          <div className="hidden grid-cols-12 gap-3 border-b border-[#E5E5E0] bg-[#F7F7F5] px-4 py-2.5 text-[10px] font-semibold tracking-[0.06em] text-[#71717A] uppercase md:grid">
            <span className="col-span-2">{t.awbHeader}</span>
            <span className="col-span-2">{t.brandLangHeader}</span>
            <span className="col-span-4">{t.summaryHeader}</span>
            <span className="col-span-2">{t.issueHeader}</span>
            <span className="col-span-2 text-right">{t.outcomeHeader}</span>
          </div>

          <div className="divide-y divide-[#E5E5E0]">
            {pageItems.map((ticket) => (
              <button
                key={ticket.conversation_id}
                type="button"
                onClick={() =>
                  navigate(`/resolved-tickets/${encodeURIComponent(ticket.conversation_id)}`)
                }
                className="group grid w-full cursor-pointer grid-cols-1 items-center gap-2 px-4 py-3 text-left transition-colors hover:bg-[#F7F7F5] md:grid-cols-12 md:gap-3"
              >
                <div className="flex items-center gap-2 md:col-span-2">
                  <BrandAvatar brand={ticket.brand} size="sm" />
                  <span className="font-mono-code truncate text-[12px] font-semibold text-[#111113]">
                    {ticket.awb}
                  </span>
                </div>
                <div className="md:col-span-2">
                  <p className="truncate text-[12px] font-medium text-[#111113]">{ticket.brand}</p>
                  <p className="text-[11px] text-[#71717A]">
                    {getLanguageLabel(ticket.language, language)}
                  </p>
                </div>
                <div className="md:col-span-4">
                  <p className="text-[12px] leading-snug text-[#3F3F46]">{ticket.summary_line}</p>
                </div>
                <div className="md:col-span-2">
                  <p className="truncate text-[11px] text-[#52525B]">
                    {getReasonLabel(ticket.reason_code, language)}
                  </p>
                </div>
                <div className="flex items-center justify-end gap-2 md:col-span-2">
                  <StatusPill status={ticket.action} />
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#A1A1AA] transition-transform group-hover:translate-x-0.5 group-hover:text-[#1D4ED8]" />
                </div>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E5E0] bg-[#F7F7F5] px-4 py-2.5 text-[12px] text-[#52525B]">
            <span className="font-mono-code text-[11px]">
              {t.showing(
                (safePage - 1) * PAGE_SIZE + 1,
                Math.min(safePage * PAGE_SIZE, items.length),
                items.length,
              )}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-[#E5E5E0] bg-white px-2 text-[11px] font-medium text-[#111113] disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                {common.prev}
              </button>
              <span className="font-mono-code px-2 text-[11px]">
                {safePage} / {totalPages}
              </span>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex h-7 cursor-pointer items-center gap-1 rounded-md border border-[#E5E5E0] bg-white px-2 text-[11px] font-medium text-[#111113] disabled:opacity-40"
              >
                {common.next}
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
