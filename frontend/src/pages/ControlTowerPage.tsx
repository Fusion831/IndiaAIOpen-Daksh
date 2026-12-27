import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  MessageSquare,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  UserCheck,
} from 'lucide-react'
import {
  executeManualAction,
  fetchMetrics,
  fetchResolvedTickets,
  fetchShipmentDetail,
  fetchShipments,
  sendMessage,
  sendReminder,
  setHumanTakeover,
  startConversation,
  syncOpenNdrs,
} from '../api'
import BrandAvatar from '../components/BrandAvatar'
import FocusCard from '../components/FocusCard'
import StatusPill from '../components/StatusPill'
import { getEventLabel, getLanguageLabel, getReasonLabel } from '../labels'
import type {
  ManualActionPayload,
  OpsFilterFacets,
  OpsMetrics,
  OpsScope,
  OpsShipmentDetail,
  OpsShipmentItem,
  ResolvedTicketSummary,
  ShipmentFilters,
} from '../types'

type DetailTab = 'chat' | 'activity' | 'action'

function trackSpot(event: React.MouseEvent<HTMLElement>) {
  const rect = event.currentTarget.getBoundingClientRect()
  event.currentTarget.style.setProperty('--mx', `${event.clientX - rect.left}px`)
  event.currentTarget.style.setProperty('--my', `${event.clientY - rect.top}px`)
}

export default function ControlTowerPage() {
  const [scope, setScope] = useState<OpsScope>('default')
  const [metrics, setMetrics] = useState<OpsMetrics | null>(null)
  const [resolvedSummary, setResolvedSummary] = useState<ResolvedTicketSummary | null>(null)
  const [resolvedCount, setResolvedCount] = useState<number>(300)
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
  const [activeTab, setActiveTab] = useState<DetailTab>('chat')
  const [showTechDetails, setShowTechDetails] = useState(false)
  const [showMaskedChat, setShowMaskedChat] = useState(false)
  const [verifyingTms, setVerifyingTms] = useState(false)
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
    setBanner({ kind: 'err', text: err instanceof Error ? err.message : 'Something went wrong' })
  }

  const refreshData = useCallback(async () => {
    try {
      const [m, list, rt] = await Promise.all([
        fetchMetrics(scope),
        fetchShipments({ ...filters, scope }),
        fetchResolvedTickets().catch(() => null),
      ])
      setMetrics(m)
      setShipments(list.items)
      setTotalShipments(list.total)
      setFacets(list.facets)
      if (rt) {
        setResolvedCount(rt.summary.total)
        setResolvedSummary(rt.summary)
      }
    } catch (err) {
      showError(err)
    }
  }, [filters, scope])

  const loadDetail = useCallback(
    async (awb: string, includeTms = false) => {
      if (includeTms) setVerifyingTms(true)
      try {
        const d = await fetchShipmentDetail(awb, includeTms, scope)
        setDetail(d)
      } catch (err) {
        showError(err)
      } finally {
        if (includeTms) setVerifyingTms(false)
      }
    },
    [scope],
  )

  useEffect(() => {
    void refreshData()
  }, [refreshData])

  useEffect(() => {
    const id = window.setInterval(() => {
      void refreshData()
    }, 10000)
    const onFocus = () => {
      void refreshData()
    }
    window.addEventListener('focus', onFocus)
    return () => {
      window.clearInterval(id)
      window.removeEventListener('focus', onFocus)
    }
  }, [refreshData])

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
      setBanner({ kind: 'ok', text: `Synced ${res.synced} open delivery issues.` })
      await refreshData()
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }

  const handleStartChat = async () => {
    if (!detail) return
    setLoading(true)
    setBanner(null)
    try {
      await startConversation(detail.awb)
      setBanner({ kind: 'ok', text: `Started customer conversation for ${detail.awb}.` })
      await Promise.all([refreshData(), loadDetail(detail.awb)])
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
          ? `You are now handling ${detail.awb}.`
          : `Returned ${detail.awb} to the assistant.`,
      })
      await Promise.all([refreshData(), loadDetail(detail.awb)])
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
            ? 'Sent 1 gentle reminder to the customer.'
            : 'Reminder limit reached — flagged for support team.',
      })
      await Promise.all([refreshData(), loadDetail(detail.awb)])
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
      await Promise.all([refreshData(), loadDetail(detail.awb)])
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
        override_reason: overrideReason.trim() || undefined,
      }
      if (actionType === 'reattempt') {
        payload.date = reattemptDate
        payload.slot = reattemptSlot
        payload.note = note.trim() || undefined
      } else if (actionType === 'address') {
        payload.line1 = line1.trim()
        payload.landmark = landmark.trim()
        payload.city = city.trim()
        payload.pincode = pincode.trim()
      } else if (actionType === 'rto') {
        payload.reason = rtoReason
      }
      const res = await executeManualAction(detail.awb, payload)
      setBanner({
        kind: res.ok ? 'ok' : 'err',
        text: res.ok
          ? 'Delivery update saved successfully.'
          : res.error ?? 'Could not save delivery update.',
      })
      await Promise.all([refreshData(), loadDetail(detail.awb)])
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }

  const rtTotal = resolvedSummary?.total ?? 0
  const rtRescued = resolvedSummary?.rescued_count ?? 0
  const rtRto = resolvedSummary?.by_action?.rto?.total ?? 0
  const rtOptOut = resolvedSummary?.by_action?.opt_out?.total ?? 0
  const rtNeedsTeam = resolvedSummary?.by_action?.no_reply?.total ?? 0
  const rtResolved = rtRescued + rtRto + rtOptOut
  const totalTracked = (metrics?.total_shipments ?? 0) + rtTotal
  const totalReached = (metrics?.contacted ?? 0) + rtTotal
  const totalSaved = (metrics?.rescued ?? 0) + rtRescued
  const totalRto = (metrics?.rto_confirmed ?? 0) + rtRto
  const totalOptOut = (metrics?.opted_out ?? 0) + rtOptOut
  const totalResolved = (metrics?.resolved ?? 0) + rtResolved
  const totalNeedsTeam = (metrics?.needs_human ?? 0) + rtNeedsTeam
  const savedRatePct = totalReached > 0 ? Math.round((totalSaved / totalReached) * 1000) / 10 : 0
  const totalCostInr = (metrics?.total_cost_inr ?? 0) + (resolvedSummary?.total_cost_inr ?? 0)
  const costPerSaveInr = totalSaved > 0 ? totalCostInr / totalSaved : 0
  const medianResolveLabel =
    metrics?.median_time_to_resolve_minutes != null
      ? `${metrics.median_time_to_resolve_minutes.toFixed(1)}m`
      : resolvedSummary?.median_latency_sec != null
        ? `${Math.round(resolvedSummary.median_latency_sec)}s`
        : '—'

  return (
    <div className="page-enter space-y-5">
      {banner && (
        <div
          className={`fade-in flex items-center justify-between rounded-[10px] border px-4 py-2.5 text-[13px] ${
            banner.kind === 'ok'
              ? 'border-[#1E4433] bg-[#0F241A] text-[#6EE7B7]'
              : 'border-[#4D2228] bg-[#241114] text-[#FCA5A5]'
          }`}
        >
          <span>{banner.text}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="cursor-pointer text-[12px] opacity-75 hover:opacity-100"
          >
            Dismiss
          </button>
        </div>
      )}

      <section className="relative overflow-hidden rounded-[14px] border border-[#232730] bg-[#101216]">
        <img
          src="/assets/control-tower-strip.jpg"
          alt=""
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-75"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#101216] via-[#101216]/90 to-transparent" />
        <div className="relative flex flex-wrap items-center justify-between gap-5 px-6 py-5">
          <div className="max-w-lg">
            <h2 className="font-display text-[22px] font-bold tracking-[-0.025em] text-[#F3F4F6]">
              Delivery Recovery Desk
            </h2>
            <p className="mt-1 text-[13px] text-[#9CA3AF]">
              Monitor active failed deliveries, step in for human support, or audit every completed
              conversation.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/resolved-tickets"
              className="group inline-flex items-center gap-2 rounded-[10px] bg-[#F3F4F6] px-4 py-2 text-[13px] font-medium text-[#0A0B0E] transition hover:bg-white"
            >
              <CheckCircle2 className="h-4 w-4" />
              Resolved Tickets ({resolvedCount})
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <button
              type="button"
              onClick={() => void handleSync()}
              disabled={loading}
              className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] border border-[#3A404D] bg-[#1C2028]/90 px-3.5 py-2 text-[13px] font-medium text-[#F3F4F6] transition hover:bg-[#232833] disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Sync New Issues
            </button>
          </div>
        </div>
      </section>

      <FocusCard className="p-0">
        <div className="grid grid-cols-2 divide-y divide-[#232730] lg:grid-cols-6 lg:divide-x lg:divide-y-0">
          <div className="px-5 py-4">
            <p className="text-[11px] font-semibold tracking-[0.06em] text-[#7D8596] uppercase">
              Reached
            </p>
            <p className="font-mono-code mt-1.5 text-[24px] font-medium tracking-tight text-[#F3F4F6]">
              {totalReached}
            </p>
            <p className="mt-0.5 text-[11px] text-[#7D8596]">of {totalTracked} tracked</p>
          </div>
          <div className="px-5 py-4">
            <p className="text-[11px] font-semibold tracking-[0.06em] text-[#7D8596] uppercase">
              Resolved
            </p>
            <p className="font-mono-code mt-1.5 text-[24px] font-medium tracking-tight text-[#F3F4F6]">
              {totalResolved}
            </p>
            <p className="mt-0.5 text-[11px] text-[#7D8596]">
              {totalSaved} saved · {totalRto} return
            </p>
          </div>
          <div className="px-5 py-4">
            <p className="text-[11px] font-semibold tracking-[0.06em] text-[#7D8596] uppercase">
              Saved Rate
            </p>
            <p className="font-mono-code mt-1.5 text-[24px] font-medium tracking-tight text-[#6EE7B7]">
              {savedRatePct}%
            </p>
            <p className="mt-0.5 text-[11px] text-[#7D8596]">{totalSaved} deliveries saved</p>
          </div>
          <div className="px-5 py-4">
            <p className="text-[11px] font-semibold tracking-[0.06em] text-[#7D8596] uppercase">
              Median Resolve
            </p>
            <p className="font-mono-code mt-1.5 text-[24px] font-medium tracking-tight text-[#F3F4F6]">
              {medianResolveLabel}
            </p>
            <p className="mt-0.5 text-[11px] text-[#7D8596]">target under 120m</p>
          </div>
          <div className="px-5 py-4">
            <p className="text-[11px] font-semibold tracking-[0.06em] text-[#7D8596] uppercase">
              Needs Team
            </p>
            <p
              className={`font-mono-code mt-1.5 text-[24px] font-medium tracking-tight ${
                totalNeedsTeam > 0 ? 'text-[#FCA5A5]' : 'text-[#F3F4F6]'
              }`}
            >
              {totalNeedsTeam}
            </p>
            <p className="mt-0.5 text-[11px] text-[#7D8596]">{totalOptOut} unsubscribed</p>
          </div>
          <div className="px-5 py-4">
            <p className="text-[11px] font-semibold tracking-[0.06em] text-[#7D8596] uppercase">
              Cost / Save
            </p>
            <p className="font-mono-code mt-1.5 text-[24px] font-medium tracking-tight text-[#F3F4F6]">
              ₹{costPerSaveInr.toFixed(2)}
            </p>
            <p className="mt-0.5 text-[11px] text-[#7D8596]">target under ₹10</p>
          </div>
        </div>
      </FocusCard>

      <section className="grid gap-5 lg:grid-cols-12">
        <div className="flex flex-col overflow-hidden rounded-[14px] border border-[#232730] bg-[#101216] lg:col-span-5">
          <div className="border-b border-[#232730] p-3.5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-0.5 rounded-[8px] border border-[#232730] bg-[#0A0B0E] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    setScope('default')
                    setSelectedAwb(null)
                  }}
                  className={`cursor-pointer rounded-[6px] px-2.5 py-1 font-medium transition ${
                    scope === 'default'
                      ? 'bg-[#1C2028] text-[#F3F4F6]'
                      : 'text-[#7D8596] hover:text-[#F3F4F6]'
                  }`}
                >
                  Live Queue
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setScope('all')
                    setSelectedAwb(null)
                  }}
                  className={`cursor-pointer rounded-[6px] px-2.5 py-1 font-medium transition ${
                    scope === 'all'
                      ? 'bg-[#1C2028] text-[#F3F4F6]'
                      : 'text-[#7D8596] hover:text-[#F3F4F6]'
                  }`}
                >
                  All Activity
                </button>
              </div>
              <span className="font-mono-code text-[11px] text-[#7D8596]">
                {totalShipments} {totalShipments === 1 ? 'item' : 'items'}
              </span>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#7D8596]" />
              <input
                type="text"
                value={filters.search ?? ''}
                onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value || undefined }))}
                placeholder="Search AWB, brand, or customer..."
                className="w-full rounded-[8px] border border-[#232730] bg-[#0A0B0E] py-2 pr-3 pl-8.5 text-[12px] text-[#F3F4F6] placeholder-[#7D8596] transition focus:border-[#3A404D] focus:outline-none"
              />
            </div>

            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <select
                value={filters.reason_code ?? ''}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, reason_code: e.target.value || undefined }))
                }
                className="rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-2.5 py-1.5 text-[12px] text-[#E5E7EB] focus:border-[#3A404D] focus:outline-none"
              >
                <option value="">All reasons</option>
                {facets.reason_codes.map((r) => (
                  <option key={r} value={r}>
                    {getReasonLabel(r)}
                  </option>
                ))}
              </select>
              <select
                value={filters.brand ?? ''}
                onChange={(e) => setFilters((f) => ({ ...f, brand: e.target.value || undefined }))}
                className="rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-2.5 py-1.5 text-[12px] text-[#E5E7EB] focus:border-[#3A404D] focus:outline-none"
              >
                <option value="">All brands</option>
                {facets.brands.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <label className="mt-2.5 flex cursor-pointer items-center gap-2 text-[12px] text-[#9CA3AF]">
              <input
                type="checkbox"
                checked={Boolean(filters.human_takeover)}
                onChange={(e) =>
                  setFilters((f) => ({
                    ...f,
                    human_takeover: e.target.checked ? true : undefined,
                  }))
                }
                className="rounded border-[#3A404D] bg-[#0A0B0E] accent-[#F3F4F6]"
              />
              Support takeovers only
            </label>
          </div>

          <div className="max-h-[540px] divide-y divide-[#1E222A] overflow-y-auto">
            {shipments.length === 0 ? (
              <div className="px-5 py-14 text-center">
                <p className="text-[13px] font-medium text-[#E5E7EB]">No delivery issues found</p>
                <p className="mt-1 text-[12px] text-[#7D8596]">
                  Click <strong className="text-[#9CA3AF]">Sync New Issues</strong> to pull open
                  items, or switch to <strong className="text-[#9CA3AF]">All Activity</strong>.
                </p>
              </div>
            ) : (
              shipments.map((item) => {
                const selected = selectedAwb === item.awb
                return (
                  <button
                    key={`${item.awb}-${item.updated_at}`}
                    type="button"
                    onMouseMove={trackSpot}
                    onClick={() => setSelectedAwb(item.awb)}
                    className={`focus-row-surface flex w-full cursor-pointer flex-col gap-2 px-4 py-3.5 text-left ${
                      selected
                        ? 'bg-[#1C2028]'
                        : 'bg-[#101216] hover:bg-[#15181E]'
                    }`}
                  >
                    {selected && (
                      <span className="pointer-events-none absolute top-2 bottom-2 left-0 w-[2px] rounded-r-full bg-[#F3F4F6]" />
                    )}
                    <div className="relative z-[1] flex items-start justify-between gap-2.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <BrandAvatar brand={item.brand} size="sm" />
                        <div className="min-w-0">
                          <p className="font-mono-code truncate text-[12px] font-medium text-[#F3F4F6]">
                            {item.awb}
                          </p>
                          <p className="truncate text-[11px] text-[#9CA3AF]">
                            {getReasonLabel(item.reason_code)}
                          </p>
                        </div>
                      </div>
                      <StatusPill status={item.status} />
                    </div>
                    <div className="relative z-[1] flex items-center justify-between text-[11px] text-[#7D8596]">
                      <span className="truncate">
                        {item.customer_name ?? 'Customer'} · {item.brand ?? 'Brand'}
                      </span>
                      <span className="shrink-0">
                        {getLanguageLabel(item.language)}
                        {item.human_takeover ? ' · Takeover' : ''}
                      </span>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-7">
          {!detail ? (
            <div className="flex h-full min-h-[460px] flex-col items-center justify-center rounded-[14px] border border-[#232730] bg-[#101216] px-8 py-12 text-center">
              <img
                src="/assets/empty-desk-emblem.jpg"
                alt=""
                className="h-32 w-32 rounded-[14px] object-cover opacity-95"
              />
              <h3 className="font-display mt-5 text-[16px] font-semibold text-[#F3F4F6]">
                Select a delivery issue
              </h3>
              <p className="mt-1.5 max-w-sm text-[13px] text-[#7D8596]">
                Pick any shipment on the left to inspect its chat history, take over as a support
                agent, or verify updates.
              </p>
              <Link
                to="/resolved-tickets"
                className="mt-5 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#E5E7EB] underline decoration-[#3A404D] underline-offset-4 transition hover:text-white hover:decoration-white"
              >
                Browse all {resolvedCount} resolved tickets
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          ) : (
            <div className="fade-in overflow-hidden rounded-[14px] border border-[#232730] bg-[#101216]">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#232730] px-5 py-4">
                <div className="flex items-center gap-3">
                  <BrandAvatar brand={detail.brand} size="lg" />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-mono-code text-[15px] font-medium text-[#F3F4F6]">
                        {detail.awb}
                      </h3>
                      <StatusPill status={detail.status} />
                      {detail.human_takeover && (
                        <span className="rounded-full border border-[#4A3B1E] bg-[#241D0F] px-2 py-0.5 text-[10px] font-medium text-[#FCD34D]">
                          Support active
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[12px] text-[#9CA3AF]">
                      {detail.brand ?? 'Brand'} · {getReasonLabel(detail.reason_code)} ·{' '}
                      {getLanguageLabel(detail.language)}
                      {detail.cod_amount ? ` · ₹${detail.cod_amount} COD` : ''}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {!detail.conversation_id && (
                    <button
                      type="button"
                      onClick={() => void handleStartChat()}
                      disabled={loading}
                      className="cursor-pointer rounded-[8px] bg-[#F3F4F6] px-3 py-1.5 text-[12px] font-medium text-[#0A0B0E] transition hover:bg-white disabled:opacity-50"
                    >
                      Start Chat
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void handleToggleTakeover()}
                    disabled={loading}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] border px-3 py-1.5 text-[12px] font-medium transition disabled:opacity-50 ${
                      detail.human_takeover
                        ? 'border-[#1E4433] bg-[#0F241A] text-[#6EE7B7]'
                        : 'border-[#3A404D] bg-[#1C2028] text-[#F3F4F6] hover:bg-[#242934]'
                    }`}
                  >
                    <UserCheck className="h-3.5 w-3.5" />
                    {detail.human_takeover ? 'Return to Assistant' : 'Take Over Chat'}
                  </button>
                  {detail.conversation_id && (
                    <button
                      type="button"
                      onClick={() => void handleReminder()}
                      disabled={loading}
                      className="cursor-pointer rounded-[8px] border border-[#232730] bg-[#15181E] px-3 py-1.5 text-[12px] font-medium text-[#E5E7EB] transition hover:border-[#3A404D] disabled:opacity-50"
                    >
                      Send Reminder
                    </button>
                  )}
                </div>
              </div>

              <div className="flex gap-1 border-b border-[#232730] px-5">
                {(
                  [
                    { id: 'chat', label: 'Conversation', icon: MessageSquare },
                    { id: 'activity', label: 'Activity Log', icon: Clock },
                    { id: 'action', label: 'Manual Update', icon: ShieldAlert },
                  ] as const
                ).map((tab) => {
                  const Icon = tab.icon
                  const active = activeTab === tab.id
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`relative inline-flex cursor-pointer items-center gap-1.5 px-3 py-3 text-[12px] font-medium transition ${
                        active ? 'text-[#F3F4F6]' : 'text-[#7D8596] hover:text-[#E5E7EB]'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {tab.label}
                      {active && (
                        <span className="absolute right-0 bottom-0 left-0 h-[2px] rounded-full bg-[#F3F4F6]" />
                      )}
                    </button>
                  )
                })}
              </div>

              {activeTab === 'chat' && (
                <div className="flex flex-col">
                  <div className="flex items-center justify-between gap-2 border-b border-[#232730] bg-[#14171D] px-4 py-2 text-[11px]">
                    <span className="text-[#7D8596]">
                      {showMaskedChat
                        ? 'Showing PII-masked text sent to LLM prompts & logs (M6)'
                        : 'Showing live customer conversation'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowMaskedChat((v) => !v)}
                      className={`cursor-pointer rounded-[6px] border px-2.5 py-1 font-medium transition ${
                        showMaskedChat
                          ? 'border-[#1E4433] bg-[#0F241A] text-[#6EE7B7]'
                          : 'border-[#232730] bg-[#0A0B0E] text-[#9CA3AF] hover:text-[#F3F4F6]'
                      }`}
                    >
                      {showMaskedChat ? 'PII Masked View: ON' : 'Show Masked LLM View'}
                    </button>
                  </div>
                  <div className="chat-surface max-h-[380px] min-h-[280px] space-y-3 overflow-y-auto p-5">
                    {detail.messages.length === 0 ? (
                      <p className="py-12 text-center text-[13px] text-[#7D8596]">
                        No messages yet. Click Start Chat to reach out to the customer.
                      </p>
                    ) : (
                      detail.messages.map((msg) => {
                        const isCustomer = msg.role === 'customer'
                        const isHuman = msg.role === 'ops_human'
                        const bodyText = showMaskedChat ? msg.masked_content : msg.content
                        return (
                          <div
                            key={msg.id}
                            className={`bubble-in flex ${isCustomer ? 'justify-end' : 'justify-start'}`}
                          >
                            <div
                              className={`max-w-[82%] rounded-[14px] px-3.5 py-2.5 text-[13px] leading-relaxed ${
                                isCustomer
                                  ? 'rounded-br-[4px] border border-[#1E4433] bg-[#10291F] text-[#ECFDF5]'
                                  : isHuman
                                    ? 'rounded-bl-[4px] border border-[#4A3B1E] bg-[#241D0F] text-[#FEF3C7]'
                                    : 'rounded-bl-[4px] border border-[#232730] bg-[#181C24] text-[#E5E7EB]'
                              }`}
                            >
                              <p className="mb-0.5 text-[10px] font-semibold tracking-[0.06em] text-[#9CA3AF] uppercase">
                                {isCustomer ? 'Customer' : isHuman ? 'Support Agent' : 'Assistant'}
                                {showMaskedChat ? ' · MASKED' : ''}
                              </p>
                              <p className="whitespace-pre-wrap">{bodyText}</p>
                            </div>
                          </div>
                        )
                      })
                    )}
                  </div>
                  <form
                    onSubmit={(e) => void handleSendMessage(e)}
                    className="flex flex-wrap items-center gap-2 border-t border-[#232730] bg-[#101216] p-3.5"
                  >
                    <select
                      value={messageSender}
                      onChange={(e) =>
                        setMessageSender(e.target.value as 'ops_human' | 'customer')
                      }
                      className="rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-2.5 py-2 text-[12px] text-[#E5E7EB] focus:border-[#3A404D] focus:outline-none"
                    >
                      <option value="ops_human">Reply as Support</option>
                      <option value="customer">Test as Customer</option>
                    </select>
                    <input
                      type="text"
                      value={messageText}
                      onChange={(e) => setMessageText(e.target.value)}
                      placeholder="Write a message..."
                      className="min-w-[180px] flex-1 rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2 text-[13px] text-[#F3F4F6] placeholder-[#7D8596] focus:border-[#3A404D] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={loading || !messageText.trim()}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] bg-[#F3F4F6] px-3.5 py-2 text-[12px] font-medium text-[#0A0B0E] transition hover:bg-white disabled:opacity-50"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Send
                    </button>
                  </form>
                </div>
              )}

              {activeTab === 'activity' && (
                <div className="space-y-3 p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[12px] text-[#9CA3AF]">
                      Chronological record for this shipment.
                    </p>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowTechDetails((v) => !v)}
                        className="cursor-pointer rounded-[8px] border border-[#232730] px-2.5 py-1 text-[11px] text-[#9CA3AF] transition hover:text-[#F3F4F6]"
                      >
                        {showTechDetails ? 'Hide technical details' : 'Show technical details'}
                      </button>
                      <button
                        type="button"
                        disabled={verifyingTms}
                        onClick={() => void loadDetail(detail.awb, true)}
                        className="cursor-pointer rounded-[8px] border border-[#3A404D] bg-[#1C2028] px-2.5 py-1 text-[11px] font-medium text-[#F3F4F6] transition hover:bg-[#242934] disabled:opacity-50"
                      >
                        {verifyingTms ? 'Verifying...' : 'Verify in Delivery System'}
                      </button>
                    </div>
                  </div>
                  <div className="max-h-[380px] divide-y divide-[#232730] overflow-y-auto rounded-[10px] border border-[#232730] bg-[#15181E]">
                    {detail.local_events.map((ev) => (
                      <div key={ev.id} className="px-3.5 py-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[12px] font-medium text-[#F3F4F6]">
                            {getEventLabel(ev.event_type)}
                          </span>
                          <span className="font-mono-code text-[11px] text-[#7D8596]">
                            {new Date(ev.occurred_at).toLocaleTimeString()}
                          </span>
                        </div>
                        {showTechDetails && (
                          <div className="mt-2 space-y-1 border-t border-[#232730] pt-2 text-[11px] text-[#9CA3AF]">
                            {ev.idempotency_key && (
                              <p className="font-mono-code text-[#6EE7B7]">
                                key: {ev.idempotency_key}
                              </p>
                            )}
                            <pre className="font-mono-code overflow-x-auto text-[10px] text-[#7D8596]">
                              {JSON.stringify(ev.payload, null, 2)}
                            </pre>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                  {detail.tms_timeline !== null && (
                    <div className="space-y-2 rounded-[10px] border border-[#1E4433] bg-[#0F241A]/45 p-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[12px] font-semibold text-[#F3F4F6]">
                          Delivery System (Live TMS) Record
                        </p>
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1E4433] bg-[#0F241A] px-2 py-0.5 text-[10px] font-medium text-[#6EE7B7]">
                          <CheckCircle2 className="h-3 w-3" />
                          Synced with TMS
                        </span>
                      </div>
                      {detail.tms_timeline.length === 0 ? (
                        <p className="text-[12px] text-[#9CA3AF]">
                          No events returned by the delivery system yet.
                        </p>
                      ) : (
                        <div className="divide-y divide-[#1E4433]/60 overflow-hidden rounded-[8px] border border-[#1E4433]/70 bg-[#101216]">
                          {detail.tms_timeline.map((entry, idx) => {
                            const label = String(
                              entry.event ?? entry.type ?? entry.status ?? `Update ${idx + 1}`,
                            )
                            const rawTime = entry.at ?? entry.timestamp ?? entry.occurred_at
                            const formattedTime = rawTime
                              ? new Date(String(rawTime)).toLocaleString()
                              : null
                            const extraEntries = Object.entries(entry).filter(
                              ([k]) =>
                                ![
                                  'event',
                                  'type',
                                  'status',
                                  'at',
                                  'timestamp',
                                  'occurred_at',
                                ].includes(k),
                            )
                            return (
                              <div key={`${label}-${idx}`} className="px-3.5 py-2.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-[12px] font-medium text-[#ECFDF5]">
                                    {label}
                                  </span>
                                  {formattedTime && (
                                    <span className="font-mono-code text-[11px] text-[#6EE7B7]/80">
                                      {formattedTime}
                                    </span>
                                  )}
                                </div>
                                {extraEntries.length > 0 && !showTechDetails && (
                                  <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-[11px] text-[#9CA3AF]">
                                    {extraEntries.map(([k, v]) => (
                                      <span key={k}>
                                        <span className="text-[#7D8596]">{k}:</span>{' '}
                                        {typeof v === 'object' ? JSON.stringify(v) : String(v)}
                                      </span>
                                    ))}
                                  </div>
                                )}
                                {showTechDetails && (
                                  <pre className="font-mono-code mt-2 overflow-x-auto border-t border-[#1E4433]/50 pt-2 text-[10px] text-[#9CA3AF]">
                                    {JSON.stringify(entry, null, 2)}
                                  </pre>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {activeTab === 'action' && (
                <form onSubmit={(e) => void handleManualAction(e)} className="space-y-3 p-5">
                  <select
                    value={actionType}
                    onChange={(e) =>
                      setActionType(e.target.value as ManualActionPayload['action'])
                    }
                    className="w-full rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2 text-[13px] text-[#F3F4F6] focus:border-[#3A404D] focus:outline-none"
                  >
                    <option value="reattempt">Reschedule delivery</option>
                    <option value="address">Update delivery address</option>
                    <option value="prepaid">Switch to online payment</option>
                    <option value="rto">Confirm return to sender</option>
                    <option value="opt_out">Unsubscribe customer (STOP)</option>
                  </select>

                  {actionType === 'reattempt' && (
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <input
                        type="date"
                        required
                        value={reattemptDate}
                        onChange={(e) => setReattemptDate(e.target.value)}
                        className="rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2 text-[13px] text-[#F3F4F6] focus:border-[#3A404D] focus:outline-none"
                      />
                      <select
                        value={reattemptSlot}
                        onChange={(e) =>
                          setReattemptSlot(
                            e.target.value as 'morning' | 'afternoon' | 'evening',
                          )
                        }
                        className="rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2 text-[13px] text-[#F3F4F6] focus:border-[#3A404D] focus:outline-none"
                      >
                        <option value="morning">Morning</option>
                        <option value="afternoon">Afternoon</option>
                        <option value="evening">Evening</option>
                      </select>
                      <input
                        type="text"
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                        placeholder="Optional courier note"
                        className="rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2 text-[13px] text-[#F3F4F6] placeholder-[#7D8596] focus:border-[#3A404D] focus:outline-none sm:col-span-2"
                      />
                    </div>
                  )}

                  {actionType === 'address' && (
                    <div className="grid gap-2.5 sm:grid-cols-2">
                      <input
                        type="text"
                        required
                        value={line1}
                        onChange={(e) => setLine1(e.target.value)}
                        placeholder="House / flat number & street"
                        className="rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2 text-[13px] text-[#F3F4F6] placeholder-[#7D8596] focus:border-[#3A404D] focus:outline-none sm:col-span-2"
                      />
                      <input
                        type="text"
                        required
                        value={landmark}
                        onChange={(e) => setLandmark(e.target.value)}
                        placeholder="Nearby landmark"
                        className="rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2 text-[13px] text-[#F3F4F6] placeholder-[#7D8596] focus:border-[#3A404D] focus:outline-none"
                      />
                      <input
                        type="text"
                        required
                        value={city}
                        onChange={(e) => setCity(e.target.value)}
                        placeholder="City"
                        className="rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2 text-[13px] text-[#F3F4F6] placeholder-[#7D8596] focus:border-[#3A404D] focus:outline-none"
                      />
                      <input
                        type="text"
                        required
                        value={pincode}
                        onChange={(e) => setPincode(e.target.value)}
                        placeholder="6-digit pincode"
                        className="rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2 text-[13px] text-[#F3F4F6] placeholder-[#7D8596] focus:border-[#3A404D] focus:outline-none"
                      />
                    </div>
                  )}

                  {actionType === 'rto' && (
                    <select
                      value={rtoReason}
                      onChange={(e) => setRtoReason(e.target.value)}
                      className="w-full rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2 text-[13px] text-[#F3F4F6] focus:border-[#3A404D] focus:outline-none"
                    >
                      <option value="customer_refused">Customer declined order</option>
                      <option value="not_ordered">Customer never ordered</option>
                    </select>
                  )}

                  <input
                    type="text"
                    value={overrideReason}
                    onChange={(e) => setOverrideReason(e.target.value)}
                    placeholder="Reason for manual update (optional)"
                    className="w-full rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2 text-[13px] text-[#F3F4F6] placeholder-[#7D8596] focus:border-[#3A404D] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="cursor-pointer rounded-[8px] bg-[#F3F4F6] px-4 py-2 text-[13px] font-medium text-[#0A0B0E] transition hover:bg-white disabled:opacity-50"
                  >
                    Save Update
                  </button>
                </form>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
