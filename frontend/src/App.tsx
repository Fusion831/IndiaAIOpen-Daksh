import { useCallback, useEffect, useState } from 'react'
import {
  executeManualAction,
  fetchBrands,
  fetchHealth,
  fetchMetrics,
  fetchShipmentDetail,
  fetchShipments,
  sendMessage,
  sendReminder,
  setHumanTakeover,
  startConversation,
  syncOpenNdrs,
} from './api'
import BrandConfigPanel from './BrandConfigPanel'
import type {
  BrandPolicy,
  HealthResponse,
  ManualActionPayload,
  OpsFilterFacets,
  OpsMetrics,
  OpsShipmentDetail,
  OpsShipmentItem,
  ShipmentFilters,
} from './types'

type ActiveTab = 'conversation' | 'timeline' | 'override'
type AppView = 'queue' | 'brands'

const STATUS_STYLES: Record<string, string> = {
  open: 'bg-slate-700/60 text-slate-200 border-slate-600/50',
  reattempt_scheduled: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  address_updated: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  prepaid_switched: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  rto_confirmed: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  opted_out: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  closed_politely: 'bg-slate-700/60 text-slate-300 border-slate-600/50',
  needs_human: 'bg-rose-500/20 text-rose-200 border-rose-500/40',
}

function StatusBadge({ status }: { status: string }) {
  const cls = STATUS_STYLES[status] ?? 'bg-slate-700/50 text-slate-200 border-slate-600/40'
  return (
    <span className={`inline-block rounded-full border px-2 py-0.5 text-[11px] font-medium ${cls}`}>
      {status.replace(/_/g, ' ')}
    </span>
  )
}

function MetricCard({
  label,
  value,
  sub,
  highlight,
}: {
  label: string
  value: string
  sub?: string
  highlight?: 'good' | 'warn' | 'bad'
}) {
  const valueColor =
    highlight === 'good'
      ? 'text-emerald-300'
      : highlight === 'warn'
        ? 'text-amber-300'
        : highlight === 'bad'
          ? 'text-rose-300'
          : 'text-white'
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900/70 px-4 py-3">
      <p className="text-[11px] font-medium tracking-wide text-slate-400 uppercase">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${valueColor}`}>{value}</p>
      {sub && <p className="mt-0.5 text-[11px] text-slate-500">{sub}</p>}
    </div>
  )
}

export default function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [metrics, setMetrics] = useState<OpsMetrics | null>(null)
  const [shipments, setShipments] = useState<OpsShipmentItem[]>([])
  const [totalShipments, setTotalShipments] = useState(0)
  const [facets, setFacets] = useState<OpsFilterFacets>({
    brands: [],
    reason_codes: [],
    statuses: [],
  })
  const [filters, setFilters] = useState<ShipmentFilters>({})
  const [selectedAwb, setSelectedAwb] = useState<string | null>(null)
  const [detail, setDetail] = useState<OpsShipmentDetail | null>(null)
  const [activeTab, setActiveTab] = useState<ActiveTab>('conversation')
  const [view, setView] = useState<AppView>('queue')
  const [brands, setBrands] = useState<BrandPolicy[]>([])
  const [loading, setLoading] = useState(false)
  const [banner, setBanner] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  const [messageText, setMessageText] = useState('')
  const [messageSender, setMessageSender] = useState<'ops_human' | 'customer'>('ops_human')

  const [actionType, setActionType] = useState<ManualActionPayload['action']>('reattempt')
  const [reattemptDate, setReattemptDate] = useState('')
  const [reattemptSlot, setReattemptSlot] = useState<'morning' | 'afternoon' | 'evening'>('morning')
  const [note, setNote] = useState('')
  const [line1, setLine1] = useState('')
  const [landmark, setLandmark] = useState('')
  const [city, setCity] = useState('')
  const [pincode, setPincode] = useState('')
  const [rtoReason, setRtoReason] = useState('customer_refused')
  const [overrideReason, setOverrideReason] = useState('')

  const showError = (err: unknown) => {
    setBanner({ kind: 'err', text: err instanceof Error ? err.message : 'Request failed' })
  }

  const refreshListAndMetrics = useCallback(async () => {
    try {
      const [h, m, list, brandList] = await Promise.all([
        fetchHealth().catch(() => null),
        fetchMetrics(),
        fetchShipments(filters),
        fetchBrands(),
      ])
      setHealth(h)
      setMetrics(m)
      setShipments(list.items)
      setTotalShipments(list.total)
      setFacets(list.facets)
      setBrands(brandList)
    } catch (err) {
      showError(err)
    }
  }, [filters])

  const loadDetail = useCallback(async (awb: string, includeTms = false) => {
    try {
      const d = await fetchShipmentDetail(awb, includeTms)
      setDetail(d)
    } catch (err) {
      showError(err)
    }
  }, [])

  useEffect(() => {
    void refreshListAndMetrics()
  }, [refreshListAndMetrics])

  useEffect(() => {
    if (selectedAwb) {
      void loadDetail(selectedAwb, false)
    } else {
      setDetail(null)
    }
  }, [selectedAwb, loadDetail])

  const handleSync = async () => {
    setLoading(true)
    setBanner(null)
    try {
      const res = await syncOpenNdrs(25)
      setBanner({ kind: 'ok', text: `Synced ${res.synced} open NDRs from TMS.` })
      await refreshListAndMetrics()
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }

  const handleStartConversation = async () => {
    if (!selectedAwb) return
    setLoading(true)
    setBanner(null)
    try {
      await startConversation(selectedAwb)
      setBanner({ kind: 'ok', text: `Conversation started for ${selectedAwb}.` })
      await Promise.all([refreshListAndMetrics(), loadDetail(selectedAwb)])
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }

  const handleToggleTakeover = async () => {
    if (!detail) return
    setLoading(true)
    setBanner(null)
    try {
      await setHumanTakeover(detail.awb, !detail.human_takeover)
      setBanner({
        kind: 'ok',
        text: !detail.human_takeover
          ? `Human takeover enabled for ${detail.awb}.`
          : `Released ${detail.awb} back to AI.`,
      })
      await Promise.all([refreshListAndMetrics(), loadDetail(detail.awb)])
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }

  const handleReminder = async () => {
    if (!detail) return
    setLoading(true)
    setBanner(null)
    try {
      const res = await sendReminder(detail.awb)
      setBanner({
        kind: 'ok',
        text:
          res.replies.length > 0
            ? 'Sent 1 reminder to customer.'
            : 'No reminder sent (escalated to ops or inactive).',
      })
      await Promise.all([refreshListAndMetrics(), loadDetail(detail.awb)])
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }

  const handleSendMessage = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!detail || !messageText.trim()) return
    setLoading(true)
    setBanner(null)
    try {
      await sendMessage(detail.awb, messageText.trim(), messageSender)
      setMessageText('')
      await Promise.all([refreshListAndMetrics(), loadDetail(detail.awb)])
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }

  const handleManualAction = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!detail) return
    setLoading(true)
    setBanner(null)
    try {
      const payload: ManualActionPayload = {
        action: actionType,
        override_reason: overrideReason || undefined,
      }
      if (actionType === 'reattempt') {
        payload.date = reattemptDate
        payload.slot = reattemptSlot
        payload.note = note || undefined
      } else if (actionType === 'address') {
        payload.line1 = line1
        payload.landmark = landmark
        payload.city = city || undefined
        payload.pincode = pincode
      } else if (actionType === 'rto') {
        payload.reason = rtoReason
      }
      const res = await executeManualAction(detail.awb, payload)
      setBanner({
        kind: res.ok ? 'ok' : 'err',
        text: res.ok
          ? `${res.action} succeeded${res.replayed ? ' (replayed from cache)' : ''}.`
          : res.error ?? `${res.action} failed.`,
      })
      await Promise.all([refreshListAndMetrics(), loadDetail(detail.awb)])
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-900/80 px-6 py-4 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold tracking-wider text-sky-400 uppercase">
              Dellivery NDR Rescue
            </p>
            <h1 className="text-xl font-bold text-white">Ops Console</h1>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex rounded-lg border border-slate-700 bg-slate-950 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setView('queue')}
                className={`cursor-pointer rounded-md px-2.5 py-1 font-medium transition ${
                  view === 'queue' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                NDR Queue
              </button>
              <button
                type="button"
                onClick={() => setView('brands')}
                className={`cursor-pointer rounded-md px-2.5 py-1 font-medium transition ${
                  view === 'brands' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                Brand Config
              </button>
            </div>
            <span
              className={`rounded-full border px-3 py-1 text-xs font-medium ${
                health?.status === 'ok'
                  ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300'
                  : 'border-rose-500/30 bg-rose-500/15 text-rose-300'
              }`}
            >
              {health?.status === 'ok' ? 'API Connected' : 'API Unreachable'}
            </span>
            <button
              type="button"
              onClick={() => void handleSync()}
              disabled={loading}
              className="cursor-pointer rounded-lg bg-sky-600 px-3.5 py-1.5 text-sm font-medium text-white transition hover:bg-sky-500 disabled:opacity-50"
            >
              Sync Open NDRs
            </button>
            <button
              type="button"
              onClick={() => void refreshListAndMetrics()}
              disabled={loading}
              className="cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-1.5 text-sm font-medium text-slate-200 transition hover:bg-slate-700 disabled:opacity-50"
            >
              Refresh
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-6 py-5">
        {banner && (
          <div
            className={`flex items-center justify-between rounded-lg border px-4 py-2 text-sm ${
              banner.kind === 'ok'
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
            }`}
          >
            <span>{banner.text}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="cursor-pointer text-xs opacity-70 hover:opacity-100"
            >
              Dismiss
            </button>
          </div>
        )}

        <section className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
          <MetricCard
            label="Contacted"
            value={String(metrics?.contacted ?? 0)}
            sub={`of ${metrics?.total_shipments ?? 0} synced`}
          />
          <MetricCard label="Resolved" value={String(metrics?.resolved ?? 0)} />
          <MetricCard
            label="Rescued %"
            value={`${metrics?.rescued_pct ?? 0}%`}
            sub={`${metrics?.rescued ?? 0} rescued`}
            highlight={(metrics?.rescued_pct ?? 0) >= 50 ? 'good' : undefined}
          />
          <MetricCard
            label="Median Resolve"
            value={
              metrics?.median_time_to_resolve_minutes != null
                ? `${metrics.median_time_to_resolve_minutes}m`
                : '—'
            }
            sub="target < 120m"
          />
          <MetricCard
            label="Needs Human"
            value={String(metrics?.needs_human ?? 0)}
            sub={`RTO ${metrics?.rto_confirmed ?? 0} · Opt-out ${metrics?.opted_out ?? 0}`}
            highlight={(metrics?.needs_human ?? 0) > 0 ? 'warn' : undefined}
          />
          <MetricCard
            label="Cost / Rescued"
            value={`₹${(metrics?.cost_per_rescued_inr ?? 0).toFixed(2)}`}
            sub={`total ₹${(metrics?.total_cost_inr ?? 0).toFixed(2)}`}
            highlight={(metrics?.cost_per_rescued_inr ?? 0) <= 10 ? 'good' : 'bad'}
          />
        </section>

        {view === 'brands' ? (
          <BrandConfigPanel
            brands={brands}
            onUpdated={(updated) =>
              setBrands((prev) =>
                prev.map((item) =>
                  item.brand.toLowerCase() === updated.brand.toLowerCase() ? updated : item,
                ),
              )
            }
            onError={showError}
            onSaved={(text) => setBanner({ kind: 'ok', text })}
          />
        ) : (
        <section className="grid gap-5 lg:grid-cols-12">
          <aside className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 lg:col-span-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-white">NDR Queue ({totalShipments})</h2>
            </div>

            <div className="mb-3 space-y-2">
              <input
                type="text"
                value={filters.search ?? ''}
                onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value || undefined }))}
                placeholder="Search AWB, brand, customer..."
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
              />
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={filters.status ?? ''}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, status: e.target.value || undefined }))
                  }
                  className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-200"
                >
                  <option value="">All statuses</option>
                  {facets.statuses.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
                <select
                  value={filters.reason_code ?? ''}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, reason_code: e.target.value || undefined }))
                  }
                  className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-200"
                >
                  <option value="">All reasons</option>
                  {facets.reason_codes.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
                <select
                  value={filters.brand ?? ''}
                  onChange={(e) =>
                    setFilters((f) => ({ ...f, brand: e.target.value || undefined }))
                  }
                  className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1.5 text-xs text-slate-200"
                >
                  <option value="">All brands</option>
                  {facets.brands.map((b) => (
                    <option key={b} value={b}>
                      {b}
                    </option>
                  ))}
                </select>
              </div>
              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={Boolean(filters.human_takeover)}
                  onChange={(e) =>
                    setFilters((f) => ({
                      ...f,
                      human_takeover: e.target.checked ? true : undefined,
                    }))
                  }
                />
                Human takeover only
              </label>
            </div>

            <div className="max-h-[560px] space-y-2 overflow-y-auto pr-1">
              {shipments.length === 0 ? (
                <p className="rounded-lg border border-dashed border-slate-800 py-10 text-center text-sm text-slate-500">
                  No shipments match. Click &quot;Sync Open NDRs&quot; to pull from TMS.
                </p>
              ) : (
                shipments.map((s) => (
                  <button
                    key={s.awb}
                    type="button"
                    onClick={() => setSelectedAwb(s.awb)}
                    className={`w-full cursor-pointer rounded-xl border p-3 text-left transition ${
                      selectedAwb === s.awb
                        ? 'border-sky-500/60 bg-sky-500/10'
                        : 'border-slate-800 bg-slate-950/60 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-xs font-semibold text-white">{s.awb}</p>
                        <p className="mt-0.5 text-xs text-slate-400">
                          {s.brand ?? '—'} · {s.reason_code ?? '—'}
                        </p>
                      </div>
                      <StatusBadge status={s.status} />
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                      <span>{s.customer_name ?? 'Customer'}</span>
                      <span>· {s.city ?? '—'}</span>
                      <span>· {s.language ?? 'en'}</span>
                      <span>· {s.message_count} msgs</span>
                      {s.human_takeover && (
                        <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-amber-300">
                          takeover
                        </span>
                      )}
                    </div>
                  </button>
                ))
              )}
            </div>
          </aside>

          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 lg:col-span-7">
            {!detail ? (
              <div className="flex h-[560px] items-center justify-center text-sm text-slate-500">
                Select a shipment from the queue to view conversation, timeline, and override tools.
              </div>
            ) : (
              <div className="flex h-full flex-col gap-4">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-mono text-base font-bold text-white">{detail.awb}</h2>
                      <StatusBadge status={detail.status} />
                      {detail.human_takeover && (
                        <span className="rounded-full border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[11px] text-amber-300">
                          human takeover
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      {detail.brand ?? '—'} · {detail.reason_code ?? '—'} ·{' '}
                      {detail.payment_mode ?? 'COD'}{' '}
                      {detail.cod_amount != null ? `₹${detail.cod_amount}` : ''} ·{' '}
                      {detail.customer_phone_masked ?? '—'} · lang: {detail.language ?? 'en'} ·
                      cost: ₹{detail.estimated_cost_inr.toFixed(3)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {!detail.conversation_id && (
                      <button
                        type="button"
                        onClick={() => void handleStartConversation()}
                        disabled={loading}
                        className="cursor-pointer rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
                      >
                        Start Outreach
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleToggleTakeover()}
                      disabled={loading}
                      className="cursor-pointer rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/25 disabled:opacity-50"
                    >
                      {detail.human_takeover ? 'Release to AI' : 'Take Over'}
                    </button>
                    {detail.conversation_id && (
                      <button
                        type="button"
                        onClick={() => void handleReminder()}
                        disabled={loading}
                        className="cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700 disabled:opacity-50"
                      >
                        Send Reminder ({detail.reminder_count}/1)
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex gap-2 border-b border-slate-800 pb-2">
                  {(['conversation', 'timeline', 'override'] as ActiveTab[]).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => setActiveTab(tab)}
                      className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition ${
                        activeTab === tab
                          ? 'bg-sky-600 text-white'
                          : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                {activeTab === 'conversation' && (
                  <div className="flex flex-1 flex-col gap-3">
                    <div className="max-h-[380px] flex-1 space-y-2 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                      {detail.messages.length === 0 ? (
                        <p className="py-10 text-center text-xs text-slate-500">
                          No messages yet. Click &quot;Start Outreach&quot; to begin.
                        </p>
                      ) : (
                        detail.messages.map((m) => (
                          <div
                            key={m.id}
                            className={`flex ${m.role === 'customer' ? 'justify-start' : 'justify-end'}`}
                          >
                            <div
                              className={`max-w-[82%] rounded-xl px-3 py-2 text-sm ${
                                m.role === 'customer'
                                  ? 'bg-slate-800 text-slate-100'
                                  : m.role === 'ops_human'
                                    ? 'bg-amber-600/30 text-amber-100 border border-amber-500/30'
                                    : 'bg-sky-600/25 text-sky-100 border border-sky-500/30'
                              }`}
                            >
                              <p className="mb-0.5 text-[10px] font-semibold uppercase opacity-65">
                                {m.role.replace('_', ' ')}
                              </p>
                              <p className="whitespace-pre-wrap">{m.content}</p>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {detail.conversation_id && (
                      <form onSubmit={(e) => void handleSendMessage(e)} className="space-y-2">
                        <div className="flex items-center gap-3 text-xs text-slate-300">
                          <label className="flex items-center gap-1.5">
                            <input
                              type="radio"
                              checked={messageSender === 'ops_human'}
                              onChange={() => setMessageSender('ops_human')}
                            />
                            Reply as Ops Human
                          </label>
                          <label className="flex items-center gap-1.5">
                            <input
                              type="radio"
                              checked={messageSender === 'customer'}
                              onChange={() => setMessageSender('customer')}
                            />
                            Simulate Customer
                          </label>
                        </div>
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={messageText}
                            onChange={(e) => setMessageText(e.target.value)}
                            placeholder={
                              messageSender === 'ops_human'
                                ? 'Type human agent reply (enables takeover)...'
                                : 'Type customer reply (en/hinglish/hi/ta or STOP)...'
                            }
                            className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-sky-500 focus:outline-none"
                          />
                          <button
                            type="submit"
                            disabled={loading || !messageText.trim()}
                            className="cursor-pointer rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-500 disabled:opacity-50"
                          >
                            Send
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}

                {activeTab === 'timeline' && (
                  <div className="space-y-3">
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => void loadDetail(detail.awb, true)}
                        disabled={loading}
                        className="cursor-pointer rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
                      >
                        Compare Live TMS
                      </button>
                    </div>
                    <div className="grid gap-3 md:grid-cols-2">
                      <div className="max-h-[420px] space-y-2 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                        <h3 className="text-xs font-semibold text-slate-300 uppercase">
                          Local Audit Timeline ({detail.local_events.length})
                        </h3>
                        {detail.local_events.map((e) => (
                          <div
                            key={e.id}
                            className="rounded-lg border border-slate-800 bg-slate-900/70 p-2 text-xs"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono font-semibold text-sky-300">
                                {e.event_type}
                              </span>
                              <span className="text-[10px] text-slate-500">{e.actor}</span>
                            </div>
                            {e.idempotency_key && (
                              <p className="mt-0.5 truncate font-mono text-[10px] text-slate-500">
                                key: {e.idempotency_key}
                              </p>
                            )}
                            <pre className="mt-1 overflow-x-auto text-[10px] text-slate-400">
                              {JSON.stringify(e.payload)}
                            </pre>
                          </div>
                        ))}
                      </div>

                      <div className="max-h-[420px] space-y-2 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                        <h3 className="text-xs font-semibold text-slate-300 uppercase">
                          Live TMS Timeline
                        </h3>
                        {detail.tms_timeline === null ? (
                          <p className="py-8 text-center text-xs text-slate-500">
                            Click &quot;Compare Live TMS&quot; to fetch on demand (saves 30 req/min
                            quota).
                          </p>
                        ) : (
                          detail.tms_timeline.map((item, idx) => (
                            <pre
                              key={idx}
                              className="overflow-x-auto rounded-lg border border-slate-800 bg-slate-900/70 p-2 text-[10px] text-slate-300"
                            >
                              {JSON.stringify(item, null, 2)}
                            </pre>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === 'override' && (
                  <form
                    onSubmit={(e) => void handleManualAction(e)}
                    className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/70 p-4"
                  >
                    <div>
                      <label className="mb-1 block text-xs font-medium text-slate-400">
                        Action
                      </label>
                      <select
                        value={actionType}
                        onChange={(e) =>
                          setActionType(e.target.value as ManualActionPayload['action'])
                        }
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                      >
                        <option value="reattempt">Schedule Re-attempt</option>
                        <option value="address">Update Address (checks pincode)</option>
                        <option value="prepaid">Switch COD to Prepaid</option>
                        <option value="rto">Trigger RTO</option>
                        <option value="opt_out">Opt-Out Customer</option>
                      </select>
                    </div>

                    {actionType === 'reattempt' && (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <input
                          type="date"
                          required
                          value={reattemptDate}
                          onChange={(e) => setReattemptDate(e.target.value)}
                          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                        />
                        <select
                          value={reattemptSlot}
                          onChange={(e) =>
                            setReattemptSlot(
                              e.target.value as 'morning' | 'afternoon' | 'evening',
                            )
                          }
                          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                        >
                          <option value="morning">Morning</option>
                          <option value="afternoon">Afternoon</option>
                          <option value="evening">Evening</option>
                        </select>
                        <input
                          type="text"
                          value={note}
                          onChange={(e) => setNote(e.target.value)}
                          placeholder="Optional delivery note"
                          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white sm:col-span-2"
                        />
                      </div>
                    )}

                    {actionType === 'address' && (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <input
                          type="text"
                          required
                          value={line1}
                          onChange={(e) => setLine1(e.target.value)}
                          placeholder="House / Flat / Street"
                          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white sm:col-span-2"
                        />
                        <input
                          type="text"
                          required
                          value={landmark}
                          onChange={(e) => setLandmark(e.target.value)}
                          placeholder="Landmark"
                          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                        />
                        <input
                          type="text"
                          required
                          value={pincode}
                          onChange={(e) => setPincode(e.target.value)}
                          placeholder="6-digit Pincode"
                          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                        />
                        <input
                          type="text"
                          value={city}
                          onChange={(e) => setCity(e.target.value)}
                          placeholder="City (defaults from NDR)"
                          className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white sm:col-span-2"
                        />
                      </div>
                    )}

                    {actionType === 'rto' && (
                      <input
                        type="text"
                        required
                        value={rtoReason}
                        onChange={(e) => setRtoReason(e.target.value)}
                        placeholder="RTO reason"
                        className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                      />
                    )}

                    <input
                      type="text"
                      value={overrideReason}
                      onChange={(e) => setOverrideReason(e.target.value)}
                      placeholder="Optional override reason (recorded in audit timeline)"
                      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white"
                    />

                    <button
                      type="submit"
                      disabled={loading}
                      className="cursor-pointer rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-500 disabled:opacity-50"
                    >
                      Execute Override
                    </button>
                  </form>
                )}
              </div>
            )}
          </section>
        </section>
        )}
      </main>
    </div>
  )
}
