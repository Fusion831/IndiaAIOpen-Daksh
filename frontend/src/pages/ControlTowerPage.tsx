import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, MapPin, RefreshCw, Search, Send, UserCheck } from 'lucide-react'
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
import StatusPill from '../components/StatusPill'
import { useLanguage } from '../context/useLanguage'
import { UI_STRINGS } from '../i18n'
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

export default function ControlTowerPage() {
  const { language } = useLanguage()
  const strings = UI_STRINGS[language]
  const t = strings.ops
  const common = strings.common

  const [scope, setScope] = useState<OpsScope>('default')
  const [metrics, setMetrics] = useState<OpsMetrics | null>(null)
  const [resolvedSummary, setResolvedSummary] = useState<ResolvedTicketSummary | null>(null)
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
  const [showMaskedChat, setShowMaskedChat] = useState(false)
  const [showJson, setShowJson] = useState(false)
  const [overrideOpen, setOverrideOpen] = useState(false)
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

  const showError = useCallback(
    (err: unknown) => {
      setBanner({ kind: 'err', text: err instanceof Error ? err.message : t.genericError })
    },
    [t.genericError],
  )

  const refreshQueue = useCallback(async () => {
    try {
      const [m, list] = await Promise.all([
        fetchMetrics(scope),
        fetchShipments({ ...filters, scope }),
      ])
      setMetrics(m)
      setShipments(list.items)
      setTotalShipments(list.total)
      setFacets(list.facets)
      setSelectedAwb((prev) => {
        if (prev && list.items.some((item) => item.awb === prev)) return prev
        return list.items[0]?.awb ?? null
      })
    } catch (err) {
      showError(err)
    }
  }, [filters, scope, showError])

  useEffect(() => {
    void fetchResolvedTickets()
      .then((res) => setResolvedSummary(res.summary))
      .catch(() => null)
  }, [])

  useEffect(() => {
    void refreshQueue()
  }, [refreshQueue])

  useEffect(() => {
    const id = window.setInterval(() => {
      void refreshQueue()
    }, 15000)
    const onFocus = () => {
      void refreshQueue()
    }
    window.addEventListener('focus', onFocus)
    return () => {
      window.clearInterval(id)
      window.removeEventListener('focus', onFocus)
    }
  }, [refreshQueue])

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
    [scope, showError],
  )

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
      setBanner({ kind: 'ok', text: t.syncedBanner(res.synced) })
      await refreshQueue()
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
      setBanner({ kind: 'ok', text: t.startedBanner(detail.awb) })
      await Promise.all([refreshQueue(), loadDetail(detail.awb)])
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
        text: !detail.human_takeover ? t.takeoverOn(detail.awb) : t.takeoverOff(detail.awb),
      })
      await Promise.all([refreshQueue(), loadDetail(detail.awb)])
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
        text: res.replies.length > 0 ? t.reminderSent : t.reminderLimit,
      })
      await Promise.all([refreshQueue(), loadDetail(detail.awb)])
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
      await Promise.all([refreshQueue(), loadDetail(detail.awb)])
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
        text: res.ok ? t.tmsSaved : res.error ?? t.tmsSaveFailed,
      })
      if (res.ok) setOverrideOpen(false)
      await Promise.all([refreshQueue(), loadDetail(detail.awb)])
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
  const rtResolved = rtRescued + rtRto + rtOptOut
  const totalReached = (metrics?.contacted ?? 0) + rtTotal
  const totalResolved = (metrics?.resolved ?? 0) + rtResolved
  const totalSaved = (metrics?.rescued ?? 0) + rtRescued
  const savedRatePct = totalReached > 0 ? ((totalSaved / totalReached) * 100).toFixed(1) : '0.0'
  const totalCost = (metrics?.total_cost_inr ?? 0) + (resolvedSummary?.total_cost_inr ?? 0)
  const costPerSave = totalSaved > 0 ? totalCost / totalSaved : 0
  const medianResolve =
    metrics?.median_time_to_resolve_minutes != null
      ? `${metrics.median_time_to_resolve_minutes.toFixed(1)}m`
      : resolvedSummary?.median_latency_sec != null
        ? `${Math.round(resolvedSummary.median_latency_sec)}s`
        : '—'

  return (
    <div className="page-enter space-y-3">
      {banner && (
        <div
          className={`fade-in flex items-center justify-between rounded-md border px-3.5 py-2 text-[12px] ${
            banner.kind === 'ok'
              ? 'border-[#ABEFC6] bg-[#ECFDF3] text-[#067647]'
              : 'border-[#FECDCA] bg-[#FEF3F2] text-[#B42318]'
          }`}
        >
          <span>{banner.text}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="cursor-pointer font-medium opacity-75 hover:opacity-100"
          >
            {common.dismiss}
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E5E5E0] bg-white px-4 py-2.5">
        <div className="flex flex-wrap items-center divide-x divide-[#E5E5E0]">
          <div className="pr-4">
            <p className="text-[10px] font-semibold tracking-[0.06em] text-[#71717A] uppercase">
              {t.contacted}
            </p>
            <p className="font-mono-code text-[16px] font-semibold text-[#111113]">{totalReached}</p>
          </div>
          <div className="px-4">
            <p className="text-[10px] font-semibold tracking-[0.06em] text-[#71717A] uppercase">
              {t.resolved}
            </p>
            <p className="font-mono-code text-[16px] font-semibold text-[#111113]">
              {totalResolved}
            </p>
          </div>
          <div className="px-4">
            <p className="text-[10px] font-semibold tracking-[0.06em] text-[#71717A] uppercase">
              {t.rescuedPct}
            </p>
            <p className="font-mono-code text-[16px] font-semibold text-[#067647]">
              {savedRatePct}%
            </p>
          </div>
          <div className="px-4">
            <p className="text-[10px] font-semibold tracking-[0.06em] text-[#71717A] uppercase">
              {t.medianResolve}
            </p>
            <p className="font-mono-code text-[16px] font-semibold text-[#111113]">
              {medianResolve}
            </p>
          </div>
          <div className="pl-4">
            <p className="text-[10px] font-semibold tracking-[0.06em] text-[#71717A] uppercase">
              {t.costPerRescue}
            </p>
            <p className="font-mono-code text-[16px] font-semibold text-[#111113]">
              ₹{costPerSave.toFixed(3)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/resolved-tickets"
            className="inline-flex h-8 items-center rounded-md border border-[#E5E5E0] bg-white px-3 text-[12px] font-medium whitespace-nowrap text-[#111113] transition hover:bg-[#F7F7F5]"
          >
            {t.resolvedBtn(rtTotal || 300)}
          </Link>
          <button
            type="button"
            onClick={() => void handleSync()}
            disabled={loading}
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md bg-[#1D4ED8] px-3 text-[12px] font-medium whitespace-nowrap text-white transition hover:bg-[#1E40AF] disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            {t.syncNow}
          </button>
        </div>
      </div>

      <section className="grid grid-cols-1 overflow-hidden rounded-lg border border-[#E5E5E0] bg-white lg:h-[calc(100vh-164px)] lg:min-h-[540px] lg:grid-cols-12">
        <div className="flex min-h-0 flex-col border-b border-[#E5E5E0] lg:col-span-3 lg:border-r lg:border-b-0">
          <div className="space-y-2 border-b border-[#E5E5E0] bg-[#F7F7F5] p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="inline-flex rounded-md border border-[#E5E5E0] bg-[#ECECE8] p-0.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => setScope('default')}
                  className={`cursor-pointer rounded-[4px] px-2 py-0.5 font-medium transition ${
                    scope === 'default'
                      ? 'bg-white text-[#111113] ring-1 ring-[#E5E5E0]'
                      : 'text-[#52525B]'
                  }`}
                >
                  {t.liveTab}
                </button>
                <button
                  type="button"
                  onClick={() => setScope('all')}
                  className={`cursor-pointer rounded-[4px] px-2 py-0.5 font-medium transition ${
                    scope === 'all'
                      ? 'bg-white text-[#111113] ring-1 ring-[#E5E5E0]'
                      : 'text-[#52525B]'
                  }`}
                >
                  {t.allTab}
                </button>
              </div>
              <span className="font-mono-code text-[11px] text-[#71717A]">
                {t.itemsCount(totalShipments)}
              </span>
            </div>

            <div className="relative">
              <label htmlFor="ops-queue-search" className="sr-only">
                {t.searchAria}
              </label>
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#71717A]" />
              <input
                id="ops-queue-search"
                name="search"
                type="text"
                value={filters.search ?? ''}
                onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value || undefined }))}
                placeholder={t.searchPlaceholder}
                className="h-8 w-full rounded-md border border-[#E5E5E0] bg-white pr-2.5 pl-8 text-[12px] text-[#111113] placeholder-[#A1A1AA] focus:border-[#1D4ED8] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-1.5">
              <label htmlFor="ops-filter-reason" className="sr-only">
                {t.filterReasonAria}
              </label>
              <select
                id="ops-filter-reason"
                name="reason_code"
                value={filters.reason_code ?? ''}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, reason_code: e.target.value || undefined }))
                }
                className="h-7 rounded-md border border-[#E5E5E0] bg-white px-2 text-[11px] text-[#3F3F46] focus:border-[#1D4ED8] focus:outline-none"
              >
                <option value="">{t.allReasons}</option>
                {facets.reason_codes.map((r) => (
                  <option key={r} value={r}>
                    {getReasonLabel(r, language)}
                  </option>
                ))}
              </select>

              <label htmlFor="ops-filter-brand" className="sr-only">
                {t.filterBrandAria}
              </label>
              <select
                id="ops-filter-brand"
                name="brand"
                value={filters.brand ?? ''}
                onChange={(e) => setFilters((f) => ({ ...f, brand: e.target.value || undefined }))}
                className="h-7 rounded-md border border-[#E5E5E0] bg-white px-2 text-[11px] text-[#3F3F46] focus:border-[#1D4ED8] focus:outline-none"
              >
                <option value="">{t.allBrands}</option>
                {facets.brands.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </div>

            <label
              htmlFor="ops-filter-takeover"
              className="flex cursor-pointer items-center gap-1.5 text-[11px] text-[#52525B]"
            >
              <input
                id="ops-filter-takeover"
                name="human_takeover"
                type="checkbox"
                checked={Boolean(filters.human_takeover)}
                onChange={(e) =>
                  setFilters((f) => ({
                    ...f,
                    human_takeover: e.target.checked ? true : undefined,
                  }))
                }
                className="accent-[#1D4ED8]"
              />
              {t.takeoversOnly}
            </label>
          </div>

          <div className="max-h-[420px] flex-1 divide-y divide-[#E5E5E0] overflow-y-auto lg:max-h-none">
            {shipments.length === 0 ? (
              <div className="px-4 py-12 text-center text-[12px] text-[#71717A]">
                {t.emptyQueuePrefix}{' '}
                <strong className="text-[#111113]">{t.emptyQueueAction}</strong>.
              </div>
            ) : (
              shipments.map((item) => {
                const active = selectedAwb === item.awb
                return (
                  <button
                    key={`${item.awb}-${item.updated_at}`}
                    type="button"
                    onClick={() => setSelectedAwb(item.awb)}
                    className={`relative flex w-full cursor-pointer flex-col gap-1.5 px-3 py-2.5 text-left transition-colors ${
                      active ? 'bg-[#EFF6FF]' : 'bg-white hover:bg-[#F7F7F5]'
                    }`}
                  >
                    {active && (
                      <span className="absolute top-0 bottom-0 left-0 w-[3px] bg-[#1D4ED8]" />
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-code truncate text-[12px] font-semibold text-[#111113]">
                        {item.awb}
                      </span>
                      <StatusPill status={item.status} />
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#52525B]">
                      <span className="truncate font-medium">{item.brand ?? t.brandFallback}</span>
                      <span className="font-mono-code shrink-0 text-[10px] text-[#71717A]">
                        {t.attemptLabel}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#71717A]">
                      <span className="truncate">{getReasonLabel(item.reason_code, language)}</span>
                      <span className="shrink-0 rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-1.5 py-0.5 text-[10px] font-medium text-[#52525B]">
                        {getLanguageLabel(item.language, language)}
                      </span>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </div>

        <div className="flex min-h-0 flex-col border-b border-[#E5E5E0] lg:col-span-5 lg:border-r lg:border-b-0">
          {!detail ? (
            <div className="flex flex-1 items-center justify-center p-8 text-center text-[13px] text-[#71717A]">
              {t.selectShipmentPrompt}
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E5E0] bg-white px-4 py-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <BrandAvatar brand={detail.brand} size="md" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-code truncate text-[13px] font-semibold text-[#111113]">
                        {detail.awb}
                      </span>
                      <StatusPill status={detail.status} />
                    </div>
                    <p className="truncate text-[11px] text-[#71717A]">
                      {detail.customer_name ?? t.customerFallback} ·{' '}
                      {getLanguageLabel(detail.language, language)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setShowMaskedChat((v) => !v)}
                    className={`h-7 cursor-pointer rounded-md border px-2 text-[11px] font-medium whitespace-nowrap transition ${
                      showMaskedChat
                        ? 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1E40AF]'
                        : 'border-[#E5E5E0] bg-white text-[#52525B] hover:text-[#111113]'
                    }`}
                  >
                    {showMaskedChat ? t.maskedLogOn : t.maskedLogOff}
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggleTakeover()}
                    disabled={loading}
                    className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-md px-2.5 text-[11px] font-medium whitespace-nowrap transition disabled:opacity-50 ${
                      detail.human_takeover
                        ? 'border border-[#FEDF89] bg-[#FFFAEB] text-[#B54708]'
                        : 'bg-[#111113] text-white hover:bg-[#27272A]'
                    }`}
                  >
                    <UserCheck className="h-3 w-3" />
                    {detail.human_takeover ? t.releaseTakeover : t.takeOver}
                  </button>
                </div>
              </div>

              <div className="min-h-[260px] flex-1 space-y-2.5 overflow-y-auto bg-[#F7F7F5] p-4">
                {detail.messages.length === 0 ? (
                  <div className="flex h-full flex-col items-center justify-center gap-3 py-10 text-center">
                    <p className="text-[13px] text-[#52525B]">{t.noMessagesYet}</p>
                    <button
                      type="button"
                      onClick={() => void handleStartChat()}
                      disabled={loading}
                      className="cursor-pointer rounded-md bg-[#1D4ED8] px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-[#1E40AF] disabled:opacity-50"
                    >
                      {t.startOutreachChat}
                    </button>
                  </div>
                ) : (
                  detail.messages.map((msg) => {
                    const isCustomer = msg.role === 'customer'
                    const isHuman = msg.role === 'ops_human'
                    const body = showMaskedChat ? msg.masked_content : msg.content
                    return (
                      <div
                        key={msg.id}
                        className={`bubble-in flex ${isCustomer ? 'justify-start' : 'justify-end'}`}
                      >
                        <div
                          className={`max-w-[84%] rounded-lg border px-3 py-2 text-[13px] leading-snug ${
                            isCustomer
                              ? 'border-[#E5E5E0] bg-white text-[#111113]'
                              : isHuman
                                ? 'border-[#FEDF89] bg-[#FFFAEB] text-[#111113]'
                                : 'border-[#BFDBFE] bg-[#EFF6FF] text-[#111113]'
                          }`}
                        >
                          <p className="mb-0.5 text-[10px] font-semibold tracking-[0.04em] text-[#71717A] uppercase">
                            {isCustomer ? t.roleCustomer : isHuman ? t.roleOpsHuman : t.roleAiAgent}
                            {showMaskedChat ? t.maskedSuffix : ''}
                          </p>
                          <p className="whitespace-pre-wrap">{body}</p>
                        </div>
                      </div>
                    )
                  })
                )}
              </div>

              <form
                onSubmit={(e) => void handleSendMessage(e)}
                className="flex items-center gap-2 border-t border-[#E5E5E0] bg-white p-3"
              >
                <label htmlFor="ops-msg-sender" className="sr-only">
                  {t.senderRoleAria}
                </label>
                <select
                  id="ops-msg-sender"
                  name="sender"
                  value={messageSender}
                  onChange={(e) => setMessageSender(e.target.value as 'ops_human' | 'customer')}
                  className="h-9 rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-2 text-[12px] text-[#111113] focus:border-[#1D4ED8] focus:outline-none"
                >
                  <option value="ops_human">{t.roleOpsHuman}</option>
                  <option value="customer">{t.roleCustomer}</option>
                </select>
                <label htmlFor="ops-msg-input" className="sr-only">
                  {t.messageTextAria}
                </label>
                <input
                  id="ops-msg-input"
                  name="message"
                  type="text"
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder={t.replyPlaceholder}
                  className="h-9 min-w-0 flex-1 rounded-md border border-[#E5E5E0] bg-white px-3 text-[13px] text-[#111113] placeholder-[#A1A1AA] focus:border-[#1D4ED8] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={loading || !messageText.trim()}
                  className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md bg-[#1D4ED8] px-3 text-[12px] font-medium whitespace-nowrap text-white hover:bg-[#1E40AF] disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" />
                  {common.send}
                </button>
              </form>
            </>
          )}
        </div>

        <div className="flex min-h-0 flex-col overflow-y-auto bg-white lg:col-span-4">
          {!detail ? (
            <div className="flex flex-1 items-center justify-center p-8 text-center text-[13px] text-[#71717A]">
              {t.selectMetadataPrompt}
            </div>
          ) : (
            <div className="divide-y divide-[#E5E5E0]">
              <div className="space-y-3 p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono-code text-[10px] font-semibold tracking-[0.08em] text-[#71717A] uppercase">
                    {t.shipmentDetails}
                  </p>
                  {detail.conversation_id && (
                    <button
                      type="button"
                      onClick={() => void handleReminder()}
                      disabled={loading}
                      className="cursor-pointer text-[11px] font-medium text-[#1D4ED8] hover:underline disabled:opacity-50"
                    >
                      {t.sendReminder}
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5 text-[12px]">
                  <div className="rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-2.5 py-2">
                    <p className="text-[10px] text-[#71717A]">{t.brand}</p>
                    <p className="font-semibold text-[#111113]">{detail.brand ?? '—'}</p>
                  </div>
                  <div className="rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-2.5 py-2">
                    <p className="text-[10px] text-[#71717A]">{t.codValue}</p>
                    <p className="font-mono-code font-semibold text-[#111113]">
                      {detail.cod_amount ? `₹${detail.cod_amount}` : t.prepaid}
                    </p>
                  </div>
                  <div className="col-span-2 rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-2.5 py-2">
                    <p className="flex items-center gap-1 text-[10px] text-[#71717A]">
                      <MapPin className="h-3 w-3" />
                      {t.deliveryAddress}
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#111113]">
                      {[
                        detail.address.line1,
                        detail.address.landmark,
                        detail.address.city,
                        detail.address.pincode,
                      ]
                        .filter(Boolean)
                        .join(', ') || t.noAddress}
                    </p>
                    <div className="mt-1.5 flex items-center gap-2 text-[11px]">
                      <span className="font-mono-code text-[#52525B]">
                        {t.phoneLabel}: {detail.customer_phone_masked ?? '—'}
                      </span>
                      {typeof detail.address.pincode === 'string' &&
                        detail.address.pincode.length === 6 && (
                          <span className="rounded-md border border-[#ABEFC6] bg-[#ECFDF3] px-1.5 py-0.5 text-[10px] font-medium text-[#067647]">
                            {detail.address.pincode}
                          </span>
                        )}
                    </div>
                  </div>
                </div>

                <div className="rounded-md border border-[#E5E5E0]">
                  <button
                    type="button"
                    onClick={() => setOverrideOpen((v) => !v)}
                    className="flex w-full cursor-pointer items-center justify-between px-3 py-2 text-[12px] font-medium text-[#111113] hover:bg-[#F7F7F5]"
                  >
                    <span>{t.manualOverride}</span>
                    <ChevronDown
                      className={`h-3.5 w-3.5 text-[#71717A] transition-transform ${
                        overrideOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {overrideOpen && (
                    <form
                      onSubmit={(e) => void handleManualAction(e)}
                      className="space-y-2 border-t border-[#E5E5E0] bg-[#F7F7F5] p-3"
                    >
                      <label htmlFor="ops-override-action" className="sr-only">
                        {t.overrideActionAria}
                      </label>
                      <select
                        id="ops-override-action"
                        name="action"
                        value={actionType}
                        onChange={(e) =>
                          setActionType(e.target.value as ManualActionPayload['action'])
                        }
                        className="h-8 w-full rounded-md border border-[#E5E5E0] bg-white px-2 text-[12px] text-[#111113]"
                      >
                        <option value="reattempt">{t.overrideActions.reattempt}</option>
                        <option value="address">{t.overrideActions.address}</option>
                        <option value="prepaid">{t.overrideActions.prepaid}</option>
                        <option value="rto">{t.overrideActions.rto}</option>
                        <option value="opt_out">{t.overrideActions.opt_out}</option>
                      </select>

                      {actionType === 'reattempt' && (
                        <div className="grid grid-cols-2 gap-1.5">
                          <input
                            id="ops-reattempt-date"
                            name="date"
                            type="date"
                            required
                            value={reattemptDate}
                            onChange={(e) => setReattemptDate(e.target.value)}
                            aria-label={t.reattemptDateAria}
                            className="h-8 rounded-md border border-[#E5E5E0] bg-white px-2 text-[12px]"
                          />
                          <select
                            id="ops-reattempt-slot"
                            name="slot"
                            value={reattemptSlot}
                            onChange={(e) =>
                              setReattemptSlot(
                                e.target.value as 'morning' | 'afternoon' | 'evening',
                              )
                            }
                            aria-label={t.reattemptSlotAria}
                            className="h-8 rounded-md border border-[#E5E5E0] bg-white px-2 text-[12px]"
                          >
                            <option value="morning">{t.slots.morning}</option>
                            <option value="afternoon">{t.slots.afternoon}</option>
                            <option value="evening">{t.slots.evening}</option>
                          </select>
                          <input
                            id="ops-reattempt-note"
                            name="note"
                            type="text"
                            value={note}
                            onChange={(e) => setNote(e.target.value)}
                            placeholder={t.courierNotePlaceholder}
                            className="col-span-2 h-8 rounded-md border border-[#E5E5E0] bg-white px-2 text-[12px]"
                          />
                        </div>
                      )}

                      {actionType === 'address' && (
                        <div className="grid grid-cols-2 gap-1.5">
                          <input
                            id="ops-addr-line1"
                            name="line1"
                            type="text"
                            required
                            value={line1}
                            onChange={(e) => setLine1(e.target.value)}
                            placeholder={t.flatStreetPlaceholder}
                            className="col-span-2 h-8 rounded-md border border-[#E5E5E0] bg-white px-2 text-[12px]"
                          />
                          <input
                            id="ops-addr-landmark"
                            name="landmark"
                            type="text"
                            required
                            value={landmark}
                            onChange={(e) => setLandmark(e.target.value)}
                            placeholder={t.landmarkPlaceholder}
                            className="h-8 rounded-md border border-[#E5E5E0] bg-white px-2 text-[12px]"
                          />
                          <input
                            id="ops-addr-city"
                            name="city"
                            type="text"
                            required
                            value={city}
                            onChange={(e) => setCity(e.target.value)}
                            placeholder={t.cityPlaceholder}
                            className="h-8 rounded-md border border-[#E5E5E0] bg-white px-2 text-[12px]"
                          />
                          <input
                            id="ops-addr-pin"
                            name="pincode"
                            type="text"
                            required
                            value={pincode}
                            onChange={(e) => setPincode(e.target.value)}
                            placeholder={t.pincodePlaceholder}
                            className="font-mono-code col-span-2 h-8 rounded-md border border-[#E5E5E0] bg-white px-2 text-[12px]"
                          />
                        </div>
                      )}

                      {actionType === 'rto' && (
                        <select
                          id="ops-rto-reason"
                          name="rto_reason"
                          value={rtoReason}
                          onChange={(e) => setRtoReason(e.target.value)}
                          aria-label={t.rtoReasonAria}
                          className="h-8 w-full rounded-md border border-[#E5E5E0] bg-white px-2 text-[12px]"
                        >
                          <option value="customer_refused">{t.rtoCustomerRefused}</option>
                          <option value="not_ordered">{t.rtoNotOrdered}</option>
                        </select>
                      )}

                      <input
                        id="ops-override-reason"
                        name="override_reason"
                        type="text"
                        value={overrideReason}
                        onChange={(e) => setOverrideReason(e.target.value)}
                        placeholder={t.overrideReasonPlaceholder}
                        className="h-8 w-full rounded-md border border-[#E5E5E0] bg-white px-2 text-[12px]"
                      />
                      <button
                        type="submit"
                        disabled={loading}
                        className="h-8 w-full cursor-pointer rounded-md bg-[#111113] text-[12px] font-medium text-white hover:bg-[#27272A] disabled:opacity-50"
                      >
                        {t.applyOverride}
                      </button>
                    </form>
                  )}
                </div>
              </div>

              <div className="space-y-3 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-mono-code text-[10px] font-semibold tracking-[0.08em] text-[#71717A] uppercase">
                    {t.auditTrail(detail.local_events.length)}
                  </p>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setShowJson((v) => !v)}
                      className="cursor-pointer rounded-md border border-[#E5E5E0] bg-white px-2 py-0.5 text-[10px] font-medium text-[#52525B] hover:text-[#111113]"
                    >
                      {showJson ? t.hideJson : t.showJson}
                    </button>
                    <button
                      type="button"
                      disabled={verifyingTms}
                      onClick={() => void loadDetail(detail.awb, true)}
                      className="cursor-pointer rounded-md border border-[#BFDBFE] bg-[#EFF6FF] px-2 py-0.5 text-[10px] font-semibold text-[#1E40AF] hover:bg-[#DBEAFE] disabled:opacity-50"
                    >
                      {verifyingTms ? common.checking : t.verifyInTms}
                    </button>
                  </div>
                </div>

                {detail.tms_timeline !== null && (
                  <div className="space-y-2 rounded-md border border-[#ABEFC6] bg-[#ECFDF3] p-3">
                    <div className="flex items-center justify-between">
                      <p className="text-[11px] font-semibold text-[#067647]">
                        {t.liveTmsVerification}
                      </p>
                      <span className="font-mono-code text-[10px] text-[#067647]">
                        {t.eventsCount(detail.tms_timeline.length)}
                      </span>
                    </div>
                    {detail.tms_timeline.length === 0 ? (
                      <p className="text-[11px] text-[#067647]">{t.noTmsEvents}</p>
                    ) : (
                      <div className="space-y-1.5">
                        {detail.tms_timeline.map((entry, idx) => (
                          <pre
                            key={idx}
                            className="font-mono-code max-h-24 overflow-auto rounded-md border border-[#ABEFC6] bg-white p-2 text-[10px] text-[#111113]"
                          >
                            {JSON.stringify(entry, null, 2)}
                          </pre>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="relative space-y-2.5 border-l border-[#E5E5E0] pl-4">
                  {detail.local_events.map((ev) => (
                    <div key={ev.id} className="relative">
                      <span className="absolute top-1.5 -left-[21px] h-2 w-2 rounded-full border-2 border-white bg-[#1D4ED8]" />
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-[12px] font-medium text-[#111113]">
                          {getEventLabel(ev.event_type, language)}
                        </p>
                        <span className="font-mono-code shrink-0 text-[10px] text-[#71717A]">
                          {new Date(ev.occurred_at).toLocaleTimeString()}
                        </span>
                      </div>
                      <p className="font-mono-code text-[10px] text-[#71717A]">
                        {ev.event_type} · {ev.actor}
                      </p>
                      {showJson && (
                        <div className="mt-1 space-y-1">
                          {ev.idempotency_key && (
                            <p className="font-mono-code break-all text-[10px] text-[#067647]">
                              key: {ev.idempotency_key}
                            </p>
                          )}
                          <pre className="font-mono-code max-h-28 overflow-auto rounded-md border border-[#E5E5E0] bg-[#F7F7F5] p-2 text-[10px] text-[#3F3F46]">
                            {JSON.stringify(ev.payload, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
