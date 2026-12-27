import { useCallback, useEffect, useState } from 'react'
import { RefreshCw, Search, ShieldCheck } from 'lucide-react'
import { fetchAuditEvents } from '../api'
import FocusCard from '../components/FocusCard'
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
        className="rounded-[4px] border border-[#1E4433] bg-[#0F241A] px-1 text-[#6EE7B7]"
      >
        {part}
      </span>
    ) : (
      <span key={idx}>{part}</span>
    ),
  )
}

export default function AuditLogPage() {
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
    <div className="page-enter space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-[26px] font-bold tracking-[-0.025em] text-[#F3F4F6]">
            Audit & Idempotency Trail
          </h2>
          <p className="mt-1 max-w-2xl text-[13px] text-[#9CA3AF]">
            Cross-shipment append-only event log from Neon PostgreSQL (`shipment_events`) showing
            idempotency keys and PII-masked payloads.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex cursor-pointer items-center gap-2 rounded-[8px] border border-[#3A404D] bg-[#1C2028] px-3.5 py-2 text-[12px] font-medium text-[#F3F4F6] transition hover:bg-[#242934] disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh ({total})
        </button>
      </div>

      <FocusCard className="p-3.5">
        <div className="grid gap-2.5 sm:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#7D8596]" />
            <input
              type="text"
              value={searchAwb}
              onChange={(e) => setSearchAwb(e.target.value)}
              placeholder="Filter by AWB..."
              className="w-full rounded-[8px] border border-[#232730] bg-[#0A0B0E] py-2 pr-3 pl-8.5 text-[12px] text-[#F3F4F6] placeholder-[#7D8596] focus:border-[#3A404D] focus:outline-none"
            />
          </div>
          <select
            value={eventType}
            onChange={(e) => setEventType(e.target.value)}
            className="rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-2.5 py-2 text-[12px] text-[#E5E7EB] focus:border-[#3A404D] focus:outline-none"
          >
            <option value="">All events</option>
            {eventTypes.map((et) => (
              <option key={et} value={et}>
                {getEventLabel(et)}
              </option>
            ))}
          </select>
          <select
            value={actor}
            onChange={(e) => setActor(e.target.value)}
            className="rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-2.5 py-2 text-[12px] text-[#E5E7EB] focus:border-[#3A404D] focus:outline-none"
          >
            <option value="">All actors</option>
            {actors.map((a) => (
              <option key={a} value={a}>
                {a}
              </option>
            ))}
          </select>
        </div>
      </FocusCard>

      <div className="overflow-hidden rounded-[14px] border border-[#232730] bg-[#101216]">
        {items.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <ShieldCheck className="mx-auto h-8 w-8 text-[#7D8596]" />
            <p className="mt-3 text-[13px] font-medium text-[#E5E7EB]">No audit events matched</p>
            <p className="mt-1 text-[12px] text-[#7D8596]">
              Sync open delivery issues or send a chat message to populate live events.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#1E222A]">
            {items.map((ev) => (
              <div key={ev.id} className="space-y-2 px-5 py-3.5 hover:bg-[#15181E]/70">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-code rounded-[6px] border border-[#232730] bg-[#0A0B0E] px-2 py-0.5 text-[11px] font-medium text-[#F3F4F6]">
                      {ev.awb}
                    </span>
                    <span className="text-[13px] font-medium text-[#F3F4F6]">
                      {getEventLabel(ev.event_type)}
                    </span>
                    <span className="rounded-full border border-[#232730] bg-[#15181E] px-2 py-0.5 text-[10px] font-medium text-[#9CA3AF] uppercase">
                      {ev.actor}
                    </span>
                  </div>
                  <span className="font-mono-code text-[11px] text-[#7D8596]">
                    {new Date(ev.occurred_at).toLocaleString()}
                  </span>
                </div>
                {ev.idempotency_key && (
                  <p className="font-mono-code text-[11px] text-[#6EE7B7]">
                    idempotency_key: {ev.idempotency_key}
                  </p>
                )}
                {Object.keys(ev.payload).length > 0 && (
                  <pre className="font-mono-code overflow-x-auto rounded-[8px] border border-[#232730] bg-[#0A0B0E] p-2.5 text-[11px] text-[#9CA3AF]">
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
