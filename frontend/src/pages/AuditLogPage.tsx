import { useCallback, useEffect, useState } from 'react'
import { RefreshCw, Search } from 'lucide-react'
import { fetchAuditEvents } from '../api'
import { useLanguage } from '../context/useLanguage'
import { UI_STRINGS } from '../i18n'
import { getEventLabel } from '../labels'
import type { GlobalAuditEventItem } from '../types'

function highlightRedactions(raw: string) {
  const parts = raw.split(/(\[PHONE\]|\[EMAIL\]|\[ID\]|Bearer \[REDACTED\])/g)
  return parts.map((part, idx) =>
    part === '[PHONE]' ||
    part === '[EMAIL]' ||
    part === '[ID]' ||
    part === 'Bearer [REDACTED]' ? (
      <span
        key={idx}
        className="rounded border border-[#FECDCA] bg-[#FEF3F2] px-1 font-semibold text-[#B42318]"
      >
        {part}
      </span>
    ) : (
      <span key={idx}>{part}</span>
    ),
  )
}

export default function AuditLogPage() {
  const { language } = useLanguage()
  const t = UI_STRINGS[language].audit

  const [items, setItems] = useState<GlobalAuditEventItem[]>([])
  const [total, setTotal] = useState(0)
  const [eventTypes, setEventTypes] = useState<string[]>([])
  const [actors, setActors] = useState<string[]>([])
  const [searchAwb, setSearchAwb] = useState('')
  const [eventType, setEventType] = useState('')
  const [actor, setActor] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetchAuditEvents({
        awb: searchAwb.trim() || undefined,
        event_type: eventType || undefined,
        actor: actor || undefined,
        limit: 80,
      })
      setItems(res.items)
      setTotal(res.total)
      setEventTypes(res.event_types)
      setActors(res.actors)
    } finally {
      setLoading(false)
    }
  }, [actor, eventType, searchAwb])

  useEffect(() => {
    const id = window.setTimeout(() => {
      void load()
    }, 150)
    return () => window.clearTimeout(id)
  }, [load])

  return (
    <div className="page-enter space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E5E5E0] bg-white p-3">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1">
            <label htmlFor="audit-awb-search" className="sr-only">
              {t.filterAwbAria}
            </label>
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]" />
            <input
              id="audit-awb-search"
              name="awb"
              type="text"
              value={searchAwb}
              onChange={(e) => setSearchAwb(e.target.value)}
              placeholder={t.filterAwbPlaceholder}
              className="h-8 w-full rounded-md border border-[#E5E5E0] bg-white pr-3 pl-8 text-[12px] text-[#111113] placeholder-[#A1A1AA] focus:border-[#1D4ED8] focus:outline-none"
            />
          </div>
          <label htmlFor="audit-event-filter" className="sr-only">
            {t.filterEventAria}
          </label>
          <select
            id="audit-event-filter"
            name="event_type"
            value={eventType}
            onChange={(e) => setEventType(e.target.value)}
            className="h-8 rounded-md border border-[#E5E5E0] bg-white px-2.5 text-[12px] text-[#111113] focus:border-[#1D4ED8] focus:outline-none"
          >
            <option value="">{t.allEvents}</option>
            {eventTypes.map((et) => (
              <option key={et} value={et}>
                {getEventLabel(et, language)}
              </option>
            ))}
          </select>
          <label htmlFor="audit-actor-filter" className="sr-only">
            {t.filterActorAria}
          </label>
          <select
            id="audit-actor-filter"
            name="actor"
            value={actor}
            onChange={(e) => setActor(e.target.value)}
            className="h-8 rounded-md border border-[#E5E5E0] bg-white px-2.5 text-[12px] text-[#111113] focus:border-[#1D4ED8] focus:outline-none"
          >
            <option value="">{t.allActors}</option>
            {actors.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-3 text-[12px] font-medium whitespace-nowrap text-[#111113] hover:bg-[#F2F2EE] disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          {t.refreshCount(total)}
        </button>
      </div>

      <div className="overflow-hidden rounded-lg border border-[#E5E5E0] bg-white">
        {items.length === 0 ? (
          <div className="px-6 py-12 text-center text-[13px] text-[#71717A]">{t.emptyState}</div>
        ) : (
          <div className="divide-y divide-[#E5E5E0]">
            {items.map((ev) => (
              <div key={ev.id} className="space-y-1.5 px-4 py-3 hover:bg-[#F7F7F5]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-code rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-2 py-0.5 text-[11px] font-semibold text-[#111113]">
                      {ev.awb}
                    </span>
                    <span className="text-[13px] font-medium text-[#111113]">
                      {getEventLabel(ev.event_type, language)}
                    </span>
                    <span className="rounded-md border border-[#E4E4E7] bg-[#F4F4F5] px-1.5 py-0.5 text-[10px] font-medium text-[#3F3F46] uppercase">
                      {ev.actor}
                    </span>
                  </div>
                  <span className="font-mono-code text-[11px] text-[#71717A]">
                    {new Date(ev.occurred_at).toLocaleString()}
                  </span>
                </div>
                {ev.idempotency_key && (
                  <p className="font-mono-code break-all text-[11px] text-[#067647]">
                    idempotency_key: {ev.idempotency_key}
                  </p>
                )}
                {Object.keys(ev.payload).length > 0 && (
                  <pre className="font-mono-code overflow-x-auto rounded-md border border-[#E5E5E0] bg-[#F7F7F5] p-2.5 text-[11px] text-[#3F3F46]">
                    {highlightRedactions(JSON.stringify(ev.payload))}
                  </pre>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
