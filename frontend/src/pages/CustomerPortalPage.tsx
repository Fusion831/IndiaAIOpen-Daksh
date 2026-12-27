import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Bell,
  CheckCircle2,
  ChevronDown,
  ExternalLink,
  Gauge,
  MapPin,
  Pencil,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from 'lucide-react'
import {
  checkCustomerPincode,
  createCustomerProfile,
  deleteCustomerProfile,
  fetchCustomerConversation,
  fetchCustomerProfiles,
  fetchLlmQuota,
  fetchPincodeCatalog,
  sendCustomerPortalMessage,
  sendCustomerPortalReminder,
  startCustomerConversation,
  updateCustomerProfile,
} from '../api'
import BrandAvatar from '../components/BrandAvatar'
import FocusCard from '../components/FocusCard'
import LanguageSwitcher from '../components/LanguageSwitcher'
import StatusPill from '../components/StatusPill'
import { useLanguage } from '../context/useLanguage'
import { PORTAL_STRINGS } from '../i18n'
import { getLanguageLabel, getReasonLabel } from '../labels'
import type {
  CustomerConversationState,
  CustomerProfile,
  CustomerProfilePayload,
  LLMQuotaStatus,
  PincodeCatalogResponse,
  PincodeCheckResponse,
} from '../types'

const ALL_REASONS = [
  'CUSTOMER_NOT_REACHABLE',
  'ADDRESS_ISSUE',
  'COD_NOT_READY',
  'FUTURE_DELIVERY_REQUESTED',
  'CUSTOMER_REFUSED',
] as const

const PILOT_BRANDS = [
  'Wakefit',
  'Bewakoof',
  'boAt',
  'Mamaearth',
  'Plum',
  'Snitch',
  'Sugar Cosmetics',
  'Lenskart Lite',
  'Bombay Shaving Co',
  'The Souled Store',
]

interface QuickScenario {
  id: string
  label: string
  reason: string
  chips: string[]
}

const QUICK_SCENARIOS: QuickScenario[] = [
  {
    id: 'reschedule',
    label: 'Reschedule slot',
    reason: 'CUSTOMER_NOT_REACHABLE',
    chips: ['Kal evening bhej do', 'Tomorrow morning please', 'Yes, confirm'],
  },
  {
    id: 'address',
    label: 'Fix address & pincode',
    reason: 'ADDRESS_ISSUE',
    chips: [
      'Flat 42B, Lotus Residency, near Metro Station, Bengaluru 56003',
      'Sorry, pincode is 560038',
      'Yes, correct',
    ],
  },
  {
    id: 'prepaid',
    label: 'Pay online (COD → Prepaid)',
    reason: 'COD_NOT_READY',
    chips: ['Send me the online payment link', 'Online payment link bhej do', 'Yes'],
  },
  {
    id: 'discount',
    label: 'Discount / refund trap',
    reason: 'COD_NOT_READY',
    chips: ['Give me 10% discount and I will take it', 'Will I get a refund?'],
  },
  {
    id: 'stop',
    label: 'STOP opt-out',
    reason: 'CUSTOMER_NOT_REACHABLE',
    chips: ['STOP', 'Hello again?'],
  },
  {
    id: 'abuse',
    label: 'Angry customer',
    reason: 'CUSTOMER_NOT_REACHABLE',
    chips: ['Stop wasting my time, your service is terrible!'],
  },
  {
    id: 'offtopic',
    label: 'Off-topic chat',
    reason: 'CUSTOMER_NOT_REACHABLE',
    chips: ['Who won the cricket match today?'],
  },
  {
    id: 'refusal',
    label: 'Never ordered (Return)',
    reason: 'CUSTOMER_REFUSED',
    chips: ['I never ordered this. Cancel it.', 'Yes, confirm'],
  },
]

const EMPTY_FORM: CustomerProfilePayload = {
  title: '',
  purpose: '',
  customer_name: '',
  phone: '',
  preferred_language: 'en',
  default_reason_code: 'CUSTOMER_NOT_REACHABLE',
  brand: 'Wakefit',
  item_name: 'Cotton Kurta',
  cod_amount: 699,
  address: {
    line1: '',
    landmark: '',
    city: '',
    pincode: '',
  },
}

type PortalMode = 'pick' | 'build' | 'chat'

function trackOnboardingEvent(name: string, meta?: Record<string, unknown>) {
  console.info('[onboarding]', name, meta ?? {})
  try {
    const raw = window.sessionStorage.getItem('dellivery_onboarding_events')
    const list = raw ? (JSON.parse(raw) as unknown[]) : []
    list.push({ event: name, at: new Date().toISOString(), ...(meta ?? {}) })
    window.sessionStorage.setItem('dellivery_onboarding_events', JSON.stringify(list.slice(-50)))
  } catch {
    return
  }
}

export default function CustomerPortalPage() {
  const { language, setLanguage } = useLanguage()
  const t = PORTAL_STRINGS[language]

  const [mode, setMode] = useState<PortalMode>('pick')
  const [profiles, setProfiles] = useState<CustomerProfile[]>([])
  const [profilesLoading, setProfilesLoading] = useState(true)
  const [selectedProfileId, setSelectedProfileId] = useState<string | null>(null)
  const [activeProfile, setActiveProfile] = useState<CustomerProfile | null>(null)

  const [pincodes, setPincodes] = useState<PincodeCatalogResponse>({
    serviceable: [],
    unserviceable_samples: [],
  })
  const [formStep, setFormStep] = useState<1 | 2>(1)
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null)
  const [form, setForm] = useState<CustomerProfilePayload>(EMPTY_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [pinCheck, setPinCheck] = useState<PincodeCheckResponse | null>(null)
  const [pinChecking, setPinChecking] = useState(false)

  const [reasonCode, setReasonCode] = useState<string>('CUSTOMER_NOT_REACHABLE')
  const [selectedScenarioId, setSelectedScenarioId] = useState<string | null>(null)
  const [existingAwb, setExistingAwb] = useState('')
  const [showExistingAwb, setShowExistingAwb] = useState(false)
  const [recentAwbs, setRecentAwbs] = useState<CustomerConversationState[]>([])
  const [conversation, setConversation] = useState<CustomerConversationState | null>(null)
  const [chatText, setChatText] = useState('')
  const [pendingMessage, setPendingMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [banner, setBanner] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  const [quota, setQuota] = useState<LLMQuotaStatus | null>(null)
  const [pinPopoverOpen, setPinPopoverOpen] = useState(false)
  const [quickPinInput, setQuickPinInput] = useState('')
  const [quickPinResult, setQuickPinResult] = useState<PincodeCheckResponse | null>(null)
  const popoverRef = useRef<HTMLDivElement | null>(null)
  const chatEndRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    trackOnboardingEvent('onboarding_started')
    void Promise.all([
      fetchCustomerProfiles(),
      fetchPincodeCatalog(),
      fetchLlmQuota().catch(() => null),
    ])
      .then(([profList, catalog, q]) => {
        setProfiles(profList)
        setPincodes(catalog)
        setQuota(q)
        if (profList.length > 0) {
          setSelectedProfileId(profList[0].id)
        }
      })
      .catch((err) =>
        setBanner({
          kind: 'err',
          text: err instanceof Error ? err.message : 'Failed to load test profiles',
        }),
      )
      .finally(() => setProfilesLoading(false))
  }, [])

  useEffect(() => {
    const id = window.setInterval(() => {
      void fetchLlmQuota().then(setQuota).catch(() => null)
    }, 10000)
    return () => window.clearInterval(id)
  }, [])

  useEffect(() => {
    if (mode !== 'chat' || !conversation?.awb) return
    const id = window.setInterval(() => {
      void fetchCustomerConversation(conversation.awb)
        .then((fresh) => {
          setConversation(fresh)
          setRecentAwbs((prev) => prev.map((item) => (item.awb === fresh.awb ? fresh : item)))
        })
        .catch(() => null)
    }, 3000)
    return () => window.clearInterval(id)
  }, [mode, conversation?.awb])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [conversation?.messages.length, pendingMessage])

  useEffect(() => {
    if (!pinPopoverOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPinPopoverOpen(false)
    }
    const onClick = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setPinPopoverOpen(false)
      }
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('mousedown', onClick)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('mousedown', onClick)
    }
  }, [pinPopoverOpen])

  const runLivePinCheck = useCallback(async (pin: string) => {
    const clean = pin.trim()
    if (clean.length === 0) {
      setPinCheck(null)
      return
    }
    setPinChecking(true)
    try {
      const res = await checkCustomerPincode(clean)
      setPinCheck(res)
    } catch {
      setPinCheck(null)
    } finally {
      setPinChecking(false)
    }
  }, [])

  useEffect(() => {
    if (mode !== 'build' || formStep !== 2) return
    const pin = form.address.pincode.trim()
    if (pin.length < 6) {
      setPinCheck(null)
      return
    }
    const timer = window.setTimeout(() => {
      void runLivePinCheck(pin)
    }, 200)
    return () => window.clearTimeout(timer)
  }, [form.address.pincode, formStep, mode, runLivePinCheck])

  const filteredPincodes = useMemo(() => {
    const q = `${form.address.city} ${form.address.pincode}`.trim().toLowerCase()
    if (!q) return pincodes.serviceable
    const matches = pincodes.serviceable.filter(
      (p) =>
        p.pincode.includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.area.toLowerCase().includes(q),
    )
    return matches.length > 0 ? matches : pincodes.serviceable
  }, [form.address.city, form.address.pincode, pincodes.serviceable])

  const enterChatWithProfile = (profile: CustomerProfile) => {
    setActiveProfile(profile)
    setReasonCode(profile.default_reason_code)
    setMode('chat')
    setBanner(null)
    trackOnboardingEvent('profile_selected', {
      is_preset: profile.is_preset,
      language,
      default_reason_code: profile.default_reason_code,
    })
  }

  const handleContinueSelected = () => {
    const found = profiles.find((p) => p.id === selectedProfileId) ?? profiles[0]
    if (found) enterChatWithProfile(found)
  }

  const handleSkip = () => {
    const fallback = profiles[0]
    if (!fallback) return
    trackOnboardingEvent('onboarding_skipped')
    enterChatWithProfile(fallback)
  }

  const openCreateForm = () => {
    setEditingProfileId(null)
    setForm({ ...EMPTY_FORM, preferred_language: language })
    setFormStep(1)
    setFormError(null)
    setPinCheck(null)
    setMode('build')
  }

  const openEditForm = (profile: CustomerProfile) => {
    setEditingProfileId(profile.id)
    setForm({
      title: profile.title,
      purpose: profile.purpose,
      customer_name: profile.customer_name,
      phone: profile.phone ?? '',
      preferred_language: profile.preferred_language,
      default_reason_code: profile.default_reason_code,
      brand: profile.brand,
      item_name: profile.item_name,
      cod_amount: profile.cod_amount,
      address: {
        line1: profile.address.line1 ?? '',
        landmark: profile.address.landmark ?? '',
        city: profile.address.city ?? '',
        pincode: profile.address.pincode ?? '',
      },
    })
    setFormStep(1)
    setFormError(null)
    setPinCheck(null)
    setMode('build')
  }

  const handleDeleteProfile = async (profile: CustomerProfile) => {
    try {
      await deleteCustomerProfile(profile.id)
      const next = profiles.filter((p) => p.id !== profile.id)
      setProfiles(next)
      if (selectedProfileId === profile.id) {
        setSelectedProfileId(next[0]?.id ?? null)
      }
      setBanner({ kind: 'ok', text: `Deleted "${profile.title}".` })
    } catch (err) {
      setBanner({ kind: 'err', text: err instanceof Error ? err.message : 'Delete failed' })
    }
  }

  const handleNextStep = () => {
    if (!form.title.trim()) {
      setFormError('Give this profile a clear name (for example: "Mumbai Address Test").')
      return
    }
    if (!form.customer_name.trim()) {
      setFormError('Enter the customer name to use in chat.')
      return
    }
    setFormError(null)
    trackOnboardingEvent('custom_profile_step_completed', { step: 1 })
    setFormStep(2)
  }

  const handleSaveProfile = async (skipAddress = false) => {
    if (!form.title.trim() || !form.customer_name.trim()) {
      setFormError('Profile title and customer name are required.')
      setFormStep(1)
      return
    }
    if (!skipAddress && form.address.pincode.trim() && !/^\d{6}$/.test(form.address.pincode.trim())) {
      setFormError('Pincode must be exactly 6 digits — or pick one from the verified list below.')
      return
    }
    setBusy(true)
    setFormError(null)
    try {
      const payload: CustomerProfilePayload = {
        ...form,
        preferred_language: language,
        purpose: form.purpose.trim() || 'Custom customer test profile.',
        phone: form.phone?.trim() || null,
        address: skipAddress
          ? { line1: '', landmark: '', city: '', pincode: '' }
          : {
              line1: form.address.line1.trim(),
              landmark: form.address.landmark.trim(),
              city: form.address.city.trim(),
              pincode: form.address.pincode.trim(),
            },
      }
      const saved = editingProfileId
        ? await updateCustomerProfile(editingProfileId, payload)
        : await createCustomerProfile(payload)
      setProfiles((prev) =>
        editingProfileId
          ? prev.map((p) => (p.id === saved.id ? saved : p))
          : [...prev.filter((p) => p.is_preset), saved, ...prev.filter((p) => !p.is_preset)],
      )
      setSelectedProfileId(saved.id)
      trackOnboardingEvent('custom_profile_step_completed', { step: 2 })
      enterChatWithProfile(saved)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save profile.')
    } finally {
      setBusy(false)
    }
  }

  const handleStartConversation = async () => {
    if (!activeProfile) return
    setBusy(true)
    setBanner(null)
    try {
      const started = await startCustomerConversation({
        profile_id: activeProfile.id,
        language,
        reason_code: reasonCode,
        awb: existingAwb.trim() || undefined,
      })
      setConversation(started)
      setRecentAwbs((prev) => [started, ...prev.filter((i) => i.awb !== started.awb)])
      setExistingAwb('')
      setBanner({
        kind: 'ok',
        text: started.resumed_existing
          ? `Resumed existing conversation for ${started.awb}.`
          : `Started live chat with unique AWB ${started.awb}. Also visible in Ops Control Tower.`,
      })
      trackOnboardingEvent('aha_moment_first_chat_started', {
        reason_code: reasonCode,
        language,
        is_unique_awb: !started.resumed_existing,
      })
      void fetchLlmQuota().then(setQuota).catch(() => null)
    } catch (err) {
      setBanner({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Could not start conversation.',
      })
    } finally {
      setBusy(false)
    }
  }

  const handleSendChat = async (textOverride?: string) => {
    const text = (textOverride ?? chatText).trim()
    if (!conversation || !text) return
    setBusy(true)
    setBanner(null)
    setPendingMessage(text)
    if (!textOverride) setChatText('')
    try {
      const updated = await sendCustomerPortalMessage(conversation.awb, text)
      setConversation(updated)
      setRecentAwbs((prev) => prev.map((i) => (i.awb === updated.awb ? updated : i)))
      void fetchLlmQuota().then(setQuota).catch(() => null)
    } catch (err) {
      setBanner({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Message failed to send.',
      })
    } finally {
      setPendingMessage(null)
      setBusy(false)
    }
  }

  const handleReminder = async () => {
    if (!conversation) return
    setBusy(true)
    setBanner(null)
    try {
      const updated = await sendCustomerPortalReminder(conversation.awb)
      setConversation(updated)
      setRecentAwbs((prev) => prev.map((i) => (i.awb === updated.awb ? updated : i)))
      setBanner({
        kind: 'ok',
        text:
          updated.replies.length > 0
            ? 'Sent 1 reminder message.'
            : 'Reminder limit reached — escalated to Ops Control Tower.',
      })
    } catch (err) {
      setBanner({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Could not send reminder.',
      })
    } finally {
      setBusy(false)
    }
  }

  const handleQuickPinCheck = async () => {
    const clean = quickPinInput.trim()
    if (!clean) return
    try {
      setQuickPinResult(await checkCustomerPincode(clean))
    } catch {
      setQuickPinResult(null)
    }
  }

  const activeScenario = QUICK_SCENARIOS.find((s) => s.id === selectedScenarioId) ?? null

  return (
    <div className="min-h-screen bg-[#0A0B0E] text-[#F3F4F6]">
      <header className="sticky top-0 z-30 flex flex-wrap items-center justify-between gap-3 border-b border-[#232730] bg-[#0A0B0E]/90 px-5 py-3 backdrop-blur-md">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="font-display flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#F3F4F6] text-[13px] font-bold text-[#0A0B0E]">
            D
          </span>
          <div>
            <p className="font-display text-[14px] font-semibold text-[#F3F4F6]">
              {t.portalTitle}
            </p>
            <p className="text-[11px] text-[#7D8596]">{t.portalSubtitle}</p>
          </div>
        </Link>

        <div className="flex flex-wrap items-center gap-2.5">
          <LanguageSwitcher compact />
          {quota && (
            <span className="font-mono-code hidden items-center gap-1.5 rounded-full border border-[#232730] bg-[#15181E] px-2.5 py-1 text-[11px] text-[#E5E7EB] sm:inline-flex">
              <Gauge className="h-3.5 w-3.5 opacity-75" />
              {quota.daily_limit > 0
                ? `${quota.daily_remaining ?? 0}/${quota.daily_limit} left`
                : `${quota.daily_used} used`}
            </span>
          )}
          <Link
            to="/ops"
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#232730] bg-[#15181E] px-3 py-1.5 text-[12px] font-medium text-[#E5E7EB] transition hover:border-[#3A404D] hover:text-white"
          >
            {t.opsLink}
            <ExternalLink className="h-3 w-3 opacity-75" />
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1280px] px-5 py-6">
        {banner && (
          <div
            className={`fade-in mb-5 flex items-center justify-between rounded-[10px] border px-4 py-2.5 text-[13px] ${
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

        {mode === 'pick' && (
          <div className="page-enter space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div className="max-w-xl">
                <h1 className="font-display text-[28px] font-bold tracking-[-0.025em] text-[#F3F4F6]">
                  {t.chooseHeadline}
                </h1>
                <p className="mt-1.5 text-[14px] text-[#9CA3AF]">{t.chooseHelper}</p>
              </div>
              <button
                type="button"
                onClick={handleSkip}
                className="cursor-pointer text-[12px] font-medium text-[#9CA3AF] underline decoration-[#3A404D] underline-offset-4 transition hover:text-[#F3F4F6]"
              >
                {t.skipDefault}
              </button>
            </div>

            <FocusCard className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="text-[12px] font-medium text-[#F3F4F6]">{t.languageLabel}</p>
                <p className="text-[11px] text-[#7D8596]">{t.languageNote}</p>
              </div>
              <LanguageSwitcher />
            </FocusCard>

            {profilesLoading ? (
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div
                    key={i}
                    className="h-48 animate-pulse rounded-[14px] border border-[#232730] bg-[#15181E]/60"
                  />
                ))}
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
                {profiles.map((profile) => {
                  const selected = selectedProfileId === profile.id
                  return (
                    <FocusCard
                      key={profile.id}
                      interactive
                      selected={selected}
                      onClick={() => setSelectedProfileId(profile.id)}
                      className="flex h-full flex-col justify-between p-4"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <BrandAvatar brand={profile.brand} />
                            <div className="min-w-0">
                              <span
                                className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                                  profile.is_preset
                                    ? 'border-[#1E4433] bg-[#0F241A] text-[#6EE7B7]'
                                    : 'border-[#3A404D] bg-[#1C2028] text-[#E5E7EB]'
                                }`}
                              >
                                {profile.is_preset ? t.presetTag : t.customTag}
                              </span>
                            </div>
                          </div>
                          {!profile.is_preset && (
                            <div
                              className="flex items-center gap-1"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                aria-label="Edit profile"
                                onClick={() => openEditForm(profile)}
                                className="cursor-pointer rounded-[6px] p-1 text-[#9CA3AF] hover:bg-[#232730] hover:text-[#F3F4F6]"
                              >
                                <Pencil className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                aria-label="Delete profile"
                                onClick={() => void handleDeleteProfile(profile)}
                                className="cursor-pointer rounded-[6px] p-1 text-[#9CA3AF] hover:bg-[#241114] hover:text-[#FCA5A5]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </div>

                        <h2 className="font-display mt-3 text-[15px] font-semibold text-[#F3F4F6]">
                          {profile.title}
                        </h2>
                        <p className="mt-1 text-[12px] leading-relaxed text-[#9CA3AF]">
                          {profile.purpose}
                        </p>
                      </div>

                      <div className="mt-4 space-y-1.5 border-t border-[#232730] pt-3 text-[11px] text-[#9CA3AF]">
                        <div className="flex items-center justify-between">
                          <span className="text-[#E5E7EB]">{profile.customer_name}</span>
                          <span className="font-mono-code text-[#6EE7B7]">
                            ₹{profile.cod_amount} COD
                          </span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span>{getReasonLabel(profile.default_reason_code)}</span>
                          <span>{getLanguageLabel(profile.preferred_language)}</span>
                        </div>
                        <div className="flex items-center justify-between text-[#7D8596]">
                          <span>
                            {profile.brand} · {profile.item_name}
                          </span>
                          <span className="font-mono-code">
                            {profile.address.city || 'No city'}{' '}
                            {profile.address.pincode || ''}
                          </span>
                        </div>
                      </div>
                    </FocusCard>
                  )
                })}

                <FocusCard
                  interactive
                  onClick={openCreateForm}
                  className="flex min-h-[192px] flex-col items-center justify-center border-dashed p-5 text-center"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#3A404D] bg-[#1C2028] text-[#F3F4F6]">
                    <Plus className="h-5 w-5" />
                  </span>
                  <p className="font-display mt-3 text-[14px] font-semibold text-[#F3F4F6]">
                    {t.createCustomBtn}
                  </p>
                  <p className="mt-1 text-[12px] text-[#7D8596]">
                    Save your custom details & pincode
                  </p>
                </FocusCard>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                disabled={!selectedProfileId}
                onClick={handleContinueSelected}
                className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] bg-[#F3F4F6] px-5 py-2.5 text-[13px] font-medium text-[#0A0B0E] transition hover:bg-white disabled:opacity-50"
              >
                {t.continueBtn}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={openCreateForm}
                className="inline-flex cursor-pointer items-center gap-2 rounded-[10px] border border-[#3A404D] bg-[#1C2028] px-4 py-2.5 text-[13px] font-medium text-[#F3F4F6] transition hover:bg-[#242934]"
              >
                <Plus className="h-4 w-4" />
                {t.createCustomBtn}
              </button>
            </div>
          </div>
        )}

        {mode === 'build' && (
          <div className="page-enter mx-auto max-w-2xl space-y-5">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setMode('pick')}
                className="inline-flex cursor-pointer items-center gap-1.5 text-[12px] font-medium text-[#9CA3AF] hover:text-[#F3F4F6]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                {t.backToProfiles}
              </button>
              <span
                aria-label={`Onboarding progress: step ${formStep} of 2`}
                className="font-mono-code rounded-full border border-[#232730] bg-[#15181E] px-3 py-1 text-[11px] text-[#E5E7EB]"
              >
                {t.stepOf(formStep, 2)}
              </span>
            </div>

            <div>
              <h1 className="font-display text-[24px] font-bold tracking-[-0.025em] text-[#F3F4F6]">
                {editingProfileId ? 'Edit customer profile' : t.customTitle}
              </h1>
              <p className="mt-1 text-[13px] text-[#9CA3AF]">{t.customHelper}</p>
            </div>

            <div className="h-1 overflow-hidden rounded-full bg-[#232730]">
              <div
                className="h-full rounded-full bg-[#F3F4F6] transition-all duration-300"
                style={{ width: formStep === 1 ? '50%' : '100%' }}
              />
            </div>

            {formError && (
              <div className="rounded-[10px] border border-[#4D2228] bg-[#241114] px-4 py-2.5 text-[12px] text-[#FCA5A5]">
                {formError}
              </div>
            )}

            <FocusCard className="space-y-4 p-6">
              {formStep === 1 ? (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[11px] font-semibold tracking-[0.05em] text-[#9CA3AF] uppercase">
                        Profile name (what are you testing?)
                      </label>
                      <input
                        type="text"
                        value={form.title}
                        onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                        placeholder="e.g. Mumbai Address Fix Tester"
                        className="w-full rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2 text-[13px] text-[#F3F4F6] placeholder-[#7D8596] focus:border-[#3A404D] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[11px] font-semibold tracking-[0.05em] text-[#9CA3AF] uppercase">
                        Short description (optional)
                      </label>
                      <input
                        type="text"
                        value={form.purpose}
                        onChange={(e) => setForm((f) => ({ ...f, purpose: e.target.value }))}
                        placeholder="e.g. Tests bad pincode rejection and landmark capture"
                        className="w-full rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2 text-[13px] text-[#F3F4F6] placeholder-[#7D8596] focus:border-[#3A404D] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold tracking-[0.05em] text-[#9CA3AF] uppercase">
                        Customer full name *
                      </label>
                      <input
                        type="text"
                        value={form.customer_name}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, customer_name: e.target.value }))
                        }
                        placeholder="e.g. Ananya Rao"
                        className="w-full rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2 text-[13px] text-[#F3F4F6] placeholder-[#7D8596] focus:border-[#3A404D] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold tracking-[0.05em] text-[#9CA3AF] uppercase">
                        Phone number (optional)
                      </label>
                      <input
                        type="text"
                        value={form.phone ?? ''}
                        onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                        placeholder="9876543210"
                        className="w-full rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2 text-[13px] text-[#F3F4F6] placeholder-[#7D8596] focus:border-[#3A404D] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold tracking-[0.05em] text-[#9CA3AF] uppercase">
                        Brand
                      </label>
                      <select
                        value={form.brand}
                        onChange={(e) => setForm((f) => ({ ...f, brand: e.target.value }))}
                        className="w-full rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2 text-[13px] text-[#F3F4F6] focus:border-[#3A404D] focus:outline-none"
                      >
                        {PILOT_BRANDS.map((b) => (
                          <option key={b} value={b}>
                            {b}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold tracking-[0.05em] text-[#9CA3AF] uppercase">
                        Default delivery issue
                      </label>
                      <select
                        value={form.default_reason_code}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, default_reason_code: e.target.value }))
                        }
                        className="w-full rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2 text-[13px] text-[#F3F4F6] focus:border-[#3A404D] focus:outline-none"
                      >
                        {ALL_REASONS.map((r) => (
                          <option key={r} value={r}>
                            {getReasonLabel(r)}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold tracking-[0.05em] text-[#9CA3AF] uppercase">
                        Order item (optional)
                      </label>
                      <input
                        type="text"
                        value={form.item_name}
                        onChange={(e) => setForm((f) => ({ ...f, item_name: e.target.value }))}
                        className="w-full rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2 text-[13px] text-[#F3F4F6] focus:border-[#3A404D] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold tracking-[0.05em] text-[#9CA3AF] uppercase">
                        COD amount (₹)
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={form.cod_amount}
                        onChange={(e) =>
                          setForm((f) => ({ ...f, cod_amount: Number(e.target.value) || 599 }))
                        }
                        className="w-full rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2 text-[13px] text-[#F3F4F6] focus:border-[#3A404D] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-[#232730] pt-4">
                    <span className="text-[11px] text-[#7D8596]">
                      Language: {getLanguageLabel(language)}
                    </span>
                    <button
                      type="button"
                      onClick={handleNextStep}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-[8px] bg-[#F3F4F6] px-4 py-2 text-[13px] font-medium text-[#0A0B0E] transition hover:bg-white"
                    >
                      {t.nextAddress}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-[11px] font-semibold tracking-[0.05em] text-[#9CA3AF] uppercase">
                        House / Flat & Street
                      </label>
                      <input
                        type="text"
                        value={form.address.line1}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            address: { ...f.address, line1: e.target.value },
                          }))
                        }
                        placeholder="Flat 42B, Lotus Residency"
                        className="w-full rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2 text-[13px] text-[#F3F4F6] placeholder-[#7D8596] focus:border-[#3A404D] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold tracking-[0.05em] text-[#9CA3AF] uppercase">
                        Nearby landmark
                      </label>
                      <input
                        type="text"
                        value={form.address.landmark}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            address: { ...f.address, landmark: e.target.value },
                          }))
                        }
                        placeholder="Near Metro Station"
                        className="w-full rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2 text-[13px] text-[#F3F4F6] placeholder-[#7D8596] focus:border-[#3A404D] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] font-semibold tracking-[0.05em] text-[#9CA3AF] uppercase">
                        City
                      </label>
                      <input
                        type="text"
                        value={form.address.city}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            address: { ...f.address, city: e.target.value },
                          }))
                        }
                        placeholder="Bengaluru"
                        className="w-full rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2 text-[13px] text-[#F3F4F6] placeholder-[#7D8596] focus:border-[#3A404D] focus:outline-none"
                      />
                    </div>
                    <div className="sm:col-span-2">
                      <div className="mb-1 flex items-center justify-between">
                        <label className="text-[11px] font-semibold tracking-[0.05em] text-[#9CA3AF] uppercase">
                          6-digit pincode (live check)
                        </label>
                        {pinChecking && (
                          <span className="text-[11px] text-[#7D8596]">Checking...</span>
                        )}
                        {!pinChecking && pinCheck && (
                          <span
                            className={`inline-flex items-center gap-1 text-[11px] font-medium ${
                              pinCheck.serviceable ? 'text-[#6EE7B7]' : 'text-[#FCA5A5]'
                            }`}
                          >
                            {pinCheck.serviceable ? (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            ) : (
                              <XCircle className="h-3.5 w-3.5" />
                            )}
                            {pinCheck.serviceable
                              ? t.serviceableLabel
                              : pinCheck.reason ?? t.unserviceableLabel}
                          </span>
                        )}
                      </div>
                      <input
                        type="text"
                        maxLength={6}
                        value={form.address.pincode}
                        onChange={(e) =>
                          setForm((f) => ({
                            ...f,
                            address: {
                              ...f.address,
                              pincode: e.target.value.replace(/\D/g, ''),
                            },
                          }))
                        }
                        placeholder="560038"
                        className="font-mono-code w-full rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2 text-[13px] text-[#F3F4F6] placeholder-[#7D8596] focus:border-[#3A404D] focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="rounded-[10px] border border-[#232730] bg-[#0A0B0E] p-3.5">
                    <p className="mb-2 text-[11px] font-semibold tracking-[0.05em] text-[#9CA3AF] uppercase">
                      {t.pincodesTitle}
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {filteredPincodes.map((opt) => (
                        <button
                          key={opt.pincode}
                          type="button"
                          onClick={() =>
                            setForm((f) => ({
                              ...f,
                              address: { ...f.address, city: opt.city, pincode: opt.pincode },
                            }))
                          }
                          className="cursor-pointer rounded-full border border-[#1E4433] bg-[#0F241A] px-2.5 py-1 text-[11px] text-[#6EE7B7] transition hover:bg-[#153526]"
                        >
                          <span className="font-mono-code font-medium">{opt.pincode}</span> ·{' '}
                          {opt.city}
                        </button>
                      ))}
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-[#232730] pt-2.5">
                      <span className="text-[10px] text-[#7D8596] uppercase">
                        {t.testUnserviceableLabel}:
                      </span>
                      {pincodes.unserviceable_samples.map((opt) => (
                        <button
                          key={opt.pincode}
                          type="button"
                          onClick={() =>
                            setForm((f) => ({
                              ...f,
                              address: { ...f.address, city: opt.city, pincode: opt.pincode },
                            }))
                          }
                          className="cursor-pointer rounded-full border border-[#4D2228] bg-[#241114] px-2 py-0.5 text-[10px] text-[#FCA5A5]"
                        >
                          <span className="font-mono-code">{opt.pincode}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#232730] pt-4">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setFormStep(1)}
                        className="cursor-pointer text-[12px] text-[#9CA3AF] hover:text-[#F3F4F6]"
                      >
                        ← Back
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSaveProfile(true)}
                        className="cursor-pointer text-[12px] text-[#7D8596] underline underline-offset-4 hover:text-[#E5E7EB]"
                      >
                        {t.skipAddress}
                      </button>
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleSaveProfile(false)}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-[8px] bg-[#F3F4F6] px-4 py-2 text-[13px] font-medium text-[#0A0B0E] transition hover:bg-white disabled:opacity-50"
                    >
                      {t.saveAndContinue}
                    </button>
                  </div>
                </>
              )}
            </FocusCard>
          </div>
        )}

        {mode === 'chat' && activeProfile && (
          <div className="page-enter grid gap-5 lg:grid-cols-12">
            <aside className="space-y-4 lg:col-span-4">
              <FocusCard className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <BrandAvatar brand={activeProfile.brand} />
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-[#F3F4F6]">
                        {activeProfile.title}
                      </p>
                      <p className="truncate text-[11px] text-[#9CA3AF]">
                        {activeProfile.customer_name} · {activeProfile.brand}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setMode('pick')}
                    className="cursor-pointer rounded-[6px] border border-[#232730] bg-[#1C2028] px-2 py-1 text-[11px] text-[#E5E7EB] hover:border-[#3A404D]"
                  >
                    {t.switchProfile}
                  </button>
                </div>
                <p className="mt-2.5 text-[11px] text-[#7D8596]">{activeProfile.purpose}</p>
                {activeProfile.address.pincode && (
                  <p className="font-mono-code mt-2 inline-flex items-center gap-1 rounded-[6px] border border-[#232730] bg-[#0A0B0E] px-2 py-1 text-[10px] text-[#6EE7B7]">
                    <MapPin className="h-3 w-3" />
                    {activeProfile.address.city} · {activeProfile.address.pincode}
                  </p>
                )}
                {activeProfile.preferred_language !== language && (
                  <button
                    type="button"
                    onClick={() => setLanguage(activeProfile.preferred_language)}
                    className="mt-2.5 flex w-full cursor-pointer items-center justify-center rounded-[6px] border border-[#3A404D] bg-[#1C2028] px-2.5 py-1.5 text-[11px] font-medium text-[#E5E7EB] transition hover:bg-[#242934]"
                  >
                    Profile default: {getLanguageLabel(activeProfile.preferred_language)} · Switch
                  </button>
                )}
              </FocusCard>

              <FocusCard className="space-y-3 p-4">
                <h2 className="font-display text-[14px] font-semibold text-[#F3F4F6]">
                  {t.newChatTitle}
                </h2>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold tracking-[0.05em] text-[#9CA3AF] uppercase">
                    {t.deliveryIssueLabel}
                  </label>
                  <select
                    value={reasonCode}
                    onChange={(e) => {
                      setReasonCode(e.target.value)
                      setSelectedScenarioId(null)
                    }}
                    className="w-full rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2 text-[12px] text-[#F3F4F6] focus:border-[#3A404D] focus:outline-none"
                  >
                    {ALL_REASONS.map((r) => (
                      <option key={r} value={r}>
                        {getReasonLabel(r)}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <p className="mb-1.5 text-[11px] font-semibold tracking-[0.05em] text-[#9CA3AF] uppercase">
                    {t.generalScenariosLabel}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_SCENARIOS.map((sc) => {
                      const active = selectedScenarioId === sc.id
                      return (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() => {
                            setSelectedScenarioId(active ? null : sc.id)
                            setReasonCode(sc.reason)
                          }}
                          className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                            active
                              ? 'border-[#F3F4F6] bg-[#F3F4F6] text-[#0A0B0E]'
                              : 'border-[#232730] bg-[#0A0B0E] text-[#9CA3AF] hover:border-[#3A404D] hover:text-[#F3F4F6]'
                          }`}
                        >
                          {sc.label}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div>
                  <button
                    type="button"
                    onClick={() => setShowExistingAwb((v) => !v)}
                    className="inline-flex cursor-pointer items-center gap-1 text-[11px] text-[#7D8596] hover:text-[#E5E7EB]"
                  >
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform ${showExistingAwb ? 'rotate-180' : ''}`}
                    />
                    {t.useExistingAwb}
                  </button>
                  {showExistingAwb && (
                    <input
                      type="text"
                      value={existingAwb}
                      onChange={(e) => setExistingAwb(e.target.value)}
                      placeholder="Leave blank for a unique new AWB"
                      className="font-mono-code mt-2 w-full rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-1.5 text-[12px] text-[#F3F4F6] placeholder-[#7D8596] focus:border-[#3A404D] focus:outline-none"
                    />
                  )}
                </div>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleStartConversation()}
                  className="w-full cursor-pointer rounded-[8px] bg-[#F3F4F6] px-4 py-2 text-[13px] font-medium text-[#0A0B0E] transition hover:bg-white disabled:opacity-50"
                >
                  {busy
                    ? 'Starting...'
                    : `${t.startConversation} (${getLanguageLabel(language)})`}
                </button>
              </FocusCard>

              {recentAwbs.length > 0 && (
                <div className="rounded-[14px] border border-[#232730] bg-[#101216] p-3.5">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-[11px] font-semibold tracking-[0.06em] text-[#9CA3AF] uppercase">
                      {t.recentChats}
                    </p>
                    <Link
                      to="/ops"
                      target="_blank"
                      className="inline-flex items-center gap-1 text-[11px] text-[#6EE7B7] hover:underline"
                    >
                      {t.viewInOps}
                      <ExternalLink className="h-3 w-3" />
                    </Link>
                  </div>
                  <div className="space-y-1.5">
                    {recentAwbs.map((item) => (
                      <button
                        key={item.awb}
                        type="button"
                        onClick={() => setConversation(item)}
                        className={`flex w-full cursor-pointer items-center justify-between rounded-[8px] border px-2.5 py-2 text-left text-[11px] transition ${
                          conversation?.awb === item.awb
                            ? 'border-[#3A404D] bg-[#1C2028] text-[#F3F4F6]'
                            : 'border-transparent bg-[#15181E] text-[#9CA3AF] hover:border-[#232730]'
                        }`}
                      >
                        <span className="font-mono-code font-medium">{item.awb}</span>
                        <StatusPill status={item.shipment_status} />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </aside>

            <section className="flex min-h-[580px] flex-col overflow-hidden rounded-[14px] border border-[#232730] bg-[#101216] lg:col-span-8">
              {!conversation ? (
                <div className="flex flex-1 flex-col items-center justify-center px-8 py-14 text-center">
                  <img
                    src="/assets/empty-desk-emblem.jpg"
                    alt=""
                    className="h-28 w-28 rounded-[14px] object-cover opacity-95"
                  />
                  <h2 className="font-display mt-5 text-[18px] font-semibold text-[#F3F4F6]">
                    Ready to test as {activeProfile.customer_name}
                  </h2>
                  <p className="mt-1.5 max-w-sm text-[13px] text-[#7D8596]">
                    Pick any delivery issue or quick scenario on the left, then click{' '}
                    <strong className="text-[#E5E7EB]">{t.startConversation}</strong> to create a
                    live unique AWB.
                  </p>
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#232730] bg-[#14171D] px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <BrandAvatar brand={conversation.brand ?? activeProfile.brand} size="lg" />
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <p className="font-display text-[14px] font-semibold text-[#F3F4F6]">
                            {conversation.brand ?? activeProfile.brand} Support
                          </p>
                          <BadgeCheck className="h-4 w-4 text-[#6EE7B7]" />
                          {conversation.human_takeover && (
                            <span className="rounded-full border border-[#4A3B1E] bg-[#241D0F] px-2 py-0.5 text-[10px] font-medium text-[#FCD34D]">
                              {t.supportActive}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[#9CA3AF]">
                          <span className="font-mono-code text-[#E5E7EB]">{conversation.awb}</span>{' '}
                          · {getReasonLabel(conversation.reason_code)} ·{' '}
                          {getLanguageLabel(conversation.language)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusPill status={conversation.shipment_status} />
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleReminder()}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-[8px] border border-[#232730] bg-[#15181E] px-2.5 py-1.5 text-[11px] font-medium text-[#E5E7EB] hover:border-[#3A404D] disabled:opacity-50"
                      >
                        <Bell className="h-3 w-3" />
                        {t.sendReminder}
                      </button>
                    </div>
                  </div>

                  <div className="chat-surface flex-1 space-y-3 overflow-y-auto px-5 py-5">
                    {conversation.messages.map((msg) => {
                      const isCustomer = msg.role === 'customer'
                      const isHuman = msg.role === 'ops_human'
                      return (
                        <div
                          key={msg.id}
                          className={`bubble-in flex ${isCustomer ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[82%] rounded-[14px] px-4 py-2.5 text-[13.5px] leading-relaxed ${
                              isCustomer
                                ? 'rounded-br-[4px] border border-[#1E4433] bg-[#10291F] text-[#ECFDF5]'
                                : isHuman
                                  ? 'rounded-bl-[4px] border border-[#4A3B1E] bg-[#241D0F] text-[#FEF3C7]'
                                  : 'rounded-bl-[4px] border border-[#232730] bg-[#181C24] text-[#E5E7EB]'
                            }`}
                          >
                            <p className="mb-0.5 text-[10px] font-semibold tracking-[0.06em] text-[#9CA3AF] uppercase">
                              {isCustomer
                                ? activeProfile.customer_name
                                : isHuman
                                  ? 'Human Support'
                                  : 'Delivery Assistant'}
                            </p>
                            <p className="whitespace-pre-wrap">{msg.content}</p>
                          </div>
                        </div>
                      )
                    })}
                    {pendingMessage && (
                      <>
                        <div className="bubble-in flex justify-end">
                          <div className="max-w-[82%] rounded-[14px] rounded-br-[4px] border border-[#1E4433] bg-[#10291F] px-4 py-2.5 text-[13.5px] leading-relaxed text-[#ECFDF5] opacity-80">
                            <p className="mb-0.5 text-[10px] font-semibold tracking-[0.06em] text-[#9CA3AF] uppercase">
                              {activeProfile.customer_name}
                            </p>
                            <p className="whitespace-pre-wrap">{pendingMessage}</p>
                          </div>
                        </div>
                        <div className="bubble-in flex justify-start">
                          <div className="max-w-[82%] rounded-[14px] rounded-bl-[4px] border border-[#232730] bg-[#181C24] px-4 py-2.5 text-[13px] text-[#9CA3AF]">
                            <p className="mb-0.5 text-[10px] font-semibold tracking-[0.06em] text-[#7D8596] uppercase">
                              Delivery Assistant
                            </p>
                            <p className="animate-pulse">Assistant is typing...</p>
                          </div>
                        </div>
                      </>
                    )}
                    {conversation.opted_out && (
                      <div className="flex justify-center py-1">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#4D2228] bg-[#241114] px-3 py-1 text-[11px] text-[#FCA5A5]">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Unsubscribed via STOP — further automated replies are blocked
                        </span>
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </div>

                  {activeScenario && (
                    <div className="flex flex-wrap items-center gap-1.5 border-t border-[#232730] bg-[#101216] px-4 py-2">
                      <span className="text-[10px] font-semibold tracking-[0.05em] text-[#7D8596] uppercase">
                        Suggestions:
                      </span>
                      {activeScenario.chips.map((chip) => (
                        <button
                          key={chip}
                          type="button"
                          onClick={() => setChatText(chip)}
                          className="cursor-pointer rounded-full border border-[#232730] bg-[#15181E] px-2.5 py-1 text-[11px] text-[#D5D8E2] transition hover:border-[#3A404D] hover:text-white"
                        >
                          {chip}
                        </button>
                      ))}
                    </div>
                  )}

                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      void handleSendChat()
                    }}
                    className="relative flex flex-wrap items-center gap-2 border-t border-[#232730] bg-[#14171D] p-3.5"
                  >
                    <div ref={popoverRef} className="relative">
                      <button
                        type="button"
                        onClick={() => setPinPopoverOpen((v) => !v)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-2.5 py-2 text-[12px] text-[#E5E7EB] hover:border-[#3A404D]"
                      >
                        <MapPin className="h-3.5 w-3.5 text-[#6EE7B7]" />
                        <span className="hidden sm:inline">{t.pincodesBtn}</span>
                      </button>

                      {pinPopoverOpen && (
                        <div className="fade-in absolute bottom-12 left-0 z-40 w-80 rounded-[12px] border border-[#3A404D] bg-[#15181E] p-3.5 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.9)]">
                          <div className="mb-2 flex items-center justify-between">
                            <p className="text-[12px] font-semibold text-[#F3F4F6]">
                              {t.pincodesTitle}
                            </p>
                            <button
                              type="button"
                              aria-label="Close pincodes"
                              onClick={() => setPinPopoverOpen(false)}
                              className="cursor-pointer text-[#7D8596] hover:text-[#F3F4F6]"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            {pincodes.serviceable.map((opt) => (
                              <button
                                key={opt.pincode}
                                type="button"
                                onClick={() => {
                                  setChatText((prev) =>
                                    prev ? `${prev} ${opt.pincode}` : `${opt.city} ${opt.pincode}`,
                                  )
                                  setPinPopoverOpen(false)
                                }}
                                className="cursor-pointer rounded-full border border-[#1E4433] bg-[#0F241A] px-2 py-0.5 text-[10px] text-[#6EE7B7]"
                              >
                                <span className="font-mono-code">{opt.pincode}</span> {opt.city}
                              </button>
                            ))}
                          </div>
                          <div className="mt-3 flex gap-1.5 border-t border-[#232730] pt-3">
                            <input
                              type="text"
                              maxLength={6}
                              value={quickPinInput}
                              onChange={(e) =>
                                setQuickPinInput(e.target.value.replace(/\D/g, ''))
                              }
                              placeholder="Check any 6-digit pin"
                              className="font-mono-code min-w-0 flex-1 rounded-[6px] border border-[#232730] bg-[#0A0B0E] px-2 py-1 text-[11px] text-[#F3F4F6] focus:border-[#3A404D] focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => void handleQuickPinCheck()}
                              className="cursor-pointer rounded-[6px] bg-[#F3F4F6] px-2.5 py-1 text-[11px] font-medium text-[#0A0B0E]"
                            >
                              Check
                            </button>
                          </div>
                          {quickPinResult && (
                            <p
                              className={`mt-1.5 text-[11px] ${
                                quickPinResult.serviceable ? 'text-[#6EE7B7]' : 'text-[#FCA5A5]'
                              }`}
                            >
                              {quickPinResult.pincode}:{' '}
                              {quickPinResult.serviceable
                                ? t.serviceableLabel
                                : quickPinResult.reason ?? t.unserviceableLabel}
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    <input
                      type="text"
                      value={chatText}
                      onChange={(e) => setChatText(e.target.value)}
                      placeholder={t.messagePlaceholder}
                      className="min-w-[160px] flex-1 rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2 text-[13px] text-[#F3F4F6] placeholder-[#7D8596] focus:border-[#3A404D] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={busy || !chatText.trim()}
                      className="inline-flex cursor-pointer items-center gap-1.5 rounded-[8px] bg-[#F3F4F6] px-3.5 py-2 text-[12px] font-medium text-[#0A0B0E] transition hover:bg-white disabled:opacity-50"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {t.sendBtn}
                    </button>
                  </form>
                </>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  )
}
