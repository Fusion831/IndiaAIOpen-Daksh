import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  Bell,
  Check,
  ExternalLink,
  MapPin,
  Pencil,
  Plus,
  Send,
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
  fetchPincodeCatalog,
  sendCustomerPortalMessage,
  sendCustomerPortalReminder,
  startCustomerConversation,
  updateCustomerConversationDetails,
  updateCustomerProfile,
} from '../api'
import BrandAvatar from '../components/BrandAvatar'
import LanguageSwitcher from '../components/LanguageSwitcher'
import StatusPill from '../components/StatusPill'
import { useLanguage } from '../context/useLanguage'
import { UI_STRINGS } from '../i18n'
import { getLanguageLabel, getReasonLabel } from '../labels'
import type {
  CustomerConversationState,
  CustomerProfile,
  CustomerProfilePayload,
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

const EMPTY_FORM: CustomerProfilePayload = {
  title: '',
  purpose: '',
  customer_name: '',
  phone: '',
  preferred_language: 'en',
  default_reason_code: 'CUSTOMER_NOT_REACHABLE',
  brand: 'Wakefit',
  item_name: 'Memory Foam Pillow',
  cod_amount: 799,
  address: {
    line1: '',
    landmark: '',
    city: '',
    pincode: '',
  },
}

export default function CustomerPortalPage() {
  const { language, setLanguage } = useLanguage()
  const strings = UI_STRINGS[language]
  const t = strings.portal
  const common = strings.common

  const [profiles, setProfiles] = useState<CustomerProfile[]>([])
  const [profilesLoading, setProfilesLoading] = useState(true)
  const [activeProfile, setActiveProfile] = useState<CustomerProfile | null>(null)
  const [showBuilder, setShowBuilder] = useState(false)

  const [pincodes, setPincodes] = useState<PincodeCatalogResponse>({
    serviceable: [],
    unserviceable_samples: [],
  })
  const [editingProfileId, setEditingProfileId] = useState<string | null>(null)
  const [form, setForm] = useState<CustomerProfilePayload>(EMPTY_FORM)
  const [formError, setFormError] = useState<string | null>(null)
  const [pinCheck, setPinCheck] = useState<PincodeCheckResponse | null>(null)
  const [pinChecking, setPinChecking] = useState(false)

  const [reasonCode, setReasonCode] = useState<string>('CUSTOMER_NOT_REACHABLE')
  const [selectedScenarioId, setSelectedScenarioId] = useState<string | null>(null)
  const [recentAwbs, setRecentAwbs] = useState<CustomerConversationState[]>([])
  const [conversationProfileIds, setConversationProfileIds] = useState<Record<string, string>>({})
  const [conversation, setConversation] = useState<CustomerConversationState | null>(null)
  const [chatText, setChatText] = useState('')
  const [pendingMessage, setPendingMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [banner, setBanner] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null)

  const [editingDetails, setEditingDetails] = useState(false)
  const [detailsName, setDetailsName] = useState('')
  const [detailsPhone, setDetailsPhone] = useState('')
  const [detailsLine1, setDetailsLine1] = useState('')
  const [detailsLandmark, setDetailsLandmark] = useState('')
  const [detailsCity, setDetailsCity] = useState('')
  const [detailsPincode, setDetailsPincode] = useState('')
  const [syncSavedProfile, setSyncSavedProfile] = useState(true)
  const [detailsError, setDetailsError] = useState<string | null>(null)
  const [detailsPinCheck, setDetailsPinCheck] = useState<PincodeCheckResponse | null>(null)
  const [detailsPinChecking, setDetailsPinChecking] = useState(false)
  const [detailsBusy, setDetailsBusy] = useState(false)

  const [pinPopoverOpen, setPinPopoverOpen] = useState(false)
  const [quickPinInput, setQuickPinInput] = useState('')
  const [quickPinResult, setQuickPinResult] = useState<PincodeCheckResponse | null>(null)
  const popoverRef = useRef<HTMLDivElement | null>(null)
  const chatEndRef = useRef<HTMLDivElement | null>(null)

  const getProfileTitle = useCallback(
    (profile: CustomerProfile) => {
      const defaultEn = profile.slug ? UI_STRINGS.en.portal.presets[profile.slug] : undefined
      if (
        profile.is_preset &&
        profile.slug &&
        t.presets[profile.slug] &&
        defaultEn &&
        profile.title === defaultEn.title
      ) {
        return t.presets[profile.slug].title
      }
      return profile.title
    },
    [t.presets],
  )

  const getProfilePurpose = useCallback(
    (profile: CustomerProfile) => {
      const defaultEn = profile.slug ? UI_STRINGS.en.portal.presets[profile.slug] : undefined
      if (
        profile.is_preset &&
        profile.slug &&
        t.presets[profile.slug] &&
        defaultEn &&
        profile.purpose === defaultEn.purpose
      ) {
        return t.presets[profile.slug].purpose
      }
      return profile.purpose
    },
    [t.presets],
  )

  useEffect(() => {
    void Promise.all([fetchCustomerProfiles(), fetchPincodeCatalog()])
      .then(([profList, catalog]) => {
        setProfiles(profList)
        setPincodes(catalog)
        if (profList.length > 0) {
          setActiveProfile(profList[0])
          setReasonCode(profList[0].default_reason_code)
        }
      })
      .catch((err) =>
        setBanner({
          kind: 'err',
          text: err instanceof Error ? err.message : t.loadProfilesError,
        }),
      )
      .finally(() => setProfilesLoading(false))
  }, [t.loadProfilesError])

  useEffect(() => {
    if (!conversation?.awb) return
    const id = window.setInterval(() => {
      void fetchCustomerConversation(conversation.awb)
        .then((fresh) => {
          setConversation(fresh)
          setRecentAwbs((prev) => prev.map((item) => (item.awb === fresh.awb ? fresh : item)))
        })
        .catch(() => null)
    }, 4000)
    return () => window.clearInterval(id)
  }, [conversation?.awb])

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
    if (!pin.trim()) {
      setPinCheck(null)
      return
    }
    setPinChecking(true)
    try {
      setPinCheck(await checkCustomerPincode(pin.trim()))
    } catch {
      setPinCheck(null)
    } finally {
      setPinChecking(false)
    }
  }, [])

  useEffect(() => {
    if (!showBuilder) return
    const pin = form.address.pincode.trim()
    if (pin.length < 6) {
      setPinCheck(null)
      return
    }
    const timer = window.setTimeout(() => {
      void runLivePinCheck(pin)
    }, 200)
    return () => window.clearTimeout(timer)
  }, [form.address.pincode, showBuilder, runLivePinCheck])

  useEffect(() => {
    if (!editingDetails) return
    const pin = detailsPincode.trim()
    if (pin.length < 6) {
      setDetailsPinCheck(null)
      return
    }
    const timer = window.setTimeout(() => {
      setDetailsPinChecking(true)
      void checkCustomerPincode(pin)
        .then(setDetailsPinCheck)
        .catch(() => setDetailsPinCheck(null))
        .finally(() => setDetailsPinChecking(false))
    }, 200)
    return () => window.clearTimeout(timer)
  }, [detailsPincode, editingDetails])

  const openDetailsEditor = () => {
    if (!conversation) return
    const linkedProfileId = conversationProfileIds[conversation.awb]
    const linkedProfile = linkedProfileId
      ? profiles.find((p) => p.id === linkedProfileId) ?? null
      : null
    setDetailsName(conversation.customer_name ?? linkedProfile?.customer_name ?? '')
    setDetailsPhone(conversation.phone ?? linkedProfile?.phone ?? '')
    setDetailsLine1(conversation.address.line1 ?? linkedProfile?.address.line1 ?? '')
    setDetailsLandmark(conversation.address.landmark ?? linkedProfile?.address.landmark ?? '')
    setDetailsCity(conversation.address.city ?? linkedProfile?.address.city ?? '')
    setDetailsPincode(conversation.address.pincode ?? linkedProfile?.address.pincode ?? '')
    setSyncSavedProfile(Boolean(linkedProfile && !linkedProfile.is_preset))
    setDetailsError(null)
    setDetailsPinCheck(null)
    setEditingDetails(true)
  }

  const filteredDetailsPincodes = useMemo(() => {
    const q = `${detailsCity} ${detailsPincode}`.trim().toLowerCase()
    if (!q) return pincodes.serviceable
    const matches = pincodes.serviceable.filter(
      (p) =>
        p.pincode.includes(q) ||
        p.city.toLowerCase().includes(q) ||
        p.area.toLowerCase().includes(q),
    )
    return matches.length > 0 ? matches : pincodes.serviceable
  }, [detailsCity, detailsPincode, pincodes.serviceable])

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

  const selectProfile = (profile: CustomerProfile) => {
    setActiveProfile(profile)
    setReasonCode(profile.default_reason_code)
    setShowBuilder(false)
    setBanner(null)
  }

  const openCreateForm = () => {
    setEditingProfileId(null)
    setForm({ ...EMPTY_FORM, preferred_language: language })
    setFormError(null)
    setPinCheck(null)
    setShowBuilder(true)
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
    setFormError(null)
    setPinCheck(null)
    setShowBuilder(true)
  }

  const handleDeleteProfile = async (profile: CustomerProfile) => {
    try {
      await deleteCustomerProfile(profile.id)
      const next = profiles.filter((p) => p.id !== profile.id)
      setProfiles(next)
      if (activeProfile?.id === profile.id) {
        setActiveProfile(next[0] ?? null)
      }
      setBanner({ kind: 'ok', text: t.deletedBanner(profile.title) })
    } catch (err) {
      setBanner({ kind: 'err', text: err instanceof Error ? err.message : t.deleteFailedError })
    }
  }

  const handleSaveProfile = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!form.title.trim() || !form.customer_name.trim()) {
      setFormError(t.profileRequiredError)
      return
    }
    const cleanPin = form.address.pincode.trim()
    if (cleanPin && !/^\d{6}$/.test(cleanPin)) {
      setFormError(t.pincodeDigitError)
      return
    }
    if ((form.address.line1.trim() || form.address.landmark.trim() || cleanPin) && !form.address.city.trim()) {
      setFormError(t.cityRequiredError)
      return
    }
    if (pinChecking) return
    if (cleanPin && pinCheck?.pincode === cleanPin && !pinCheck.serviceable) {
      setFormError(t.unserviceableBlockError(cleanPin))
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
        address: {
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
      setActiveProfile(saved)
      setReasonCode(saved.default_reason_code)
      setShowBuilder(false)
    } catch (err) {
      setFormError(err instanceof Error ? err.message : t.saveProfileError)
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
      })
      setConversation(started)
      setConversationProfileIds((prev) => ({ ...prev, [started.awb]: activeProfile.id }))
      setRecentAwbs((prev) => [started, ...prev.filter((i) => i.awb !== started.awb)])
    } catch (err) {
      setBanner({
        kind: 'err',
        text: err instanceof Error ? err.message : t.startChatError,
      })
    } finally {
      setBusy(false)
    }
  }

  const handleSendChat = async (textOverride?: string) => {
    const text = (textOverride ?? chatText).trim()
    if (!conversation || !text || conversation.opted_out) return
    setBusy(true)
    setBanner(null)
    setPendingMessage(text)
    if (!textOverride) setChatText('')
    try {
      const updated = await sendCustomerPortalMessage(conversation.awb, text)
      setConversation(updated)
      setRecentAwbs((prev) => prev.map((i) => (i.awb === updated.awb ? updated : i)))
    } catch (err) {
      setBanner({
        kind: 'err',
        text: err instanceof Error ? err.message : t.sendMessageError,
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
    } catch (err) {
      setBanner({
        kind: 'err',
        text: err instanceof Error ? err.message : t.reminderError,
      })
    } finally {
      setBusy(false)
    }
  }

  const handleSaveConversationDetails = async (shareInChat = false) => {
    if (!conversation) return
    const trimmedPin = detailsPincode.trim()
    const trimmedLine1 = detailsLine1.trim()
    const trimmedLandmark = detailsLandmark.trim()
    const trimmedCity = detailsCity.trim()
    if ((trimmedLine1 || trimmedLandmark || trimmedPin) && !trimmedCity) {
      setDetailsError(t.cityRequiredError)
      return
    }
    if (trimmedPin && !/^\d{6}$/.test(trimmedPin)) {
      setDetailsError(t.pincodeDigitError)
      return
    }
    if (detailsPinChecking) return
    if (trimmedPin && detailsPinCheck?.pincode === trimmedPin && !detailsPinCheck.serviceable) {
      setDetailsError(t.unserviceableBlockError(trimmedPin))
      return
    }
    const trimmedName = detailsName.trim()
    const payloadAddress = {
      line1: trimmedLine1,
      landmark: trimmedLandmark,
      city: trimmedCity,
      pincode: trimmedPin,
    }
    const linkedProfileId = conversationProfileIds[conversation.awb]
    const linkedProfile = linkedProfileId
      ? profiles.find((p) => p.id === linkedProfileId) ?? null
      : null
    setDetailsBusy(true)
    setDetailsError(null)
    setBanner(null)
    try {
      const updated = await updateCustomerConversationDetails(conversation.awb, {
        profile_id: syncSavedProfile && linkedProfile ? linkedProfile.id : undefined,
        customer_name: trimmedName || undefined,
        phone: detailsPhone.trim(),
        address: payloadAddress,
      })
      setConversation(updated)
      setRecentAwbs((prev) => prev.map((item) => (item.awb === updated.awb ? updated : item)))
      if (syncSavedProfile && linkedProfile) {
        const nextProfile: CustomerProfile = {
          ...linkedProfile,
          customer_name: updated.customer_name ?? linkedProfile.customer_name,
          phone: updated.phone,
          address: updated.address,
        }
        setProfiles((prev) => prev.map((p) => (p.id === nextProfile.id ? nextProfile : p)))
        if (activeProfile?.id === nextProfile.id) {
          setActiveProfile(nextProfile)
        }
      }
      setEditingDetails(false)
      setBanner({ kind: 'ok', text: t.detailsSavedBanner })
      if (shareInChat && !updated.opted_out) {
        const addressText = [
          payloadAddress.line1,
          payloadAddress.landmark,
          payloadAddress.city,
          payloadAddress.pincode,
        ]
          .filter(Boolean)
          .join(', ')
        if (addressText) {
          await handleSendChat(addressText)
        }
      }
    } catch (err) {
      let msg = err instanceof Error ? err.message : t.detailsSaveError
      try {
        const parsed = JSON.parse(msg) as { detail?: string }
        if (parsed.detail) msg = parsed.detail
      } catch {
        msg = err instanceof Error ? err.message : t.detailsSaveError
      }
      setDetailsError(msg)
    } finally {
      setDetailsBusy(false)
    }
  }

  const handleQuickPinCheck = async () => {
    if (!quickPinInput.trim()) return
    try {
      setQuickPinResult(await checkCustomerPincode(quickPinInput.trim()))
    } catch {
      setQuickPinResult(null)
    }
  }

  const linkedConvProfile =
    conversation && conversationProfileIds[conversation.awb]
      ? profiles.find((p) => p.id === conversationProfileIds[conversation.awb]) ?? null
      : null
  const activeScenario = t.quickScenarios.find((s) => s.id === selectedScenarioId) ?? null
  const isInputDisabled = !conversation || conversation.opted_out
  const isProfilePinBlocked = Boolean(
    pinChecking ||
      (form.address.pincode.trim().length === 6 &&
        pinCheck?.pincode === form.address.pincode.trim() &&
        !pinCheck.serviceable),
  )
  const isDetailsPinBlocked = Boolean(
    detailsPinChecking ||
      (detailsPincode.trim().length === 6 &&
        detailsPinCheck?.pincode === detailsPincode.trim() &&
        !detailsPinCheck.serviceable),
  )

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#111113]">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[#E5E5E0] bg-white px-4 lg:px-5">
        <Link to="/" className="flex min-w-0 items-center gap-2.5">
          <span className="font-display flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[#1D4ED8] text-[13px] font-bold text-white">
            D
          </span>
          <div className="min-w-0">
            <p className="font-display truncate text-[14px] leading-tight font-bold text-[#111113]">
              {t.portalTitle}
            </p>
            <p className="hidden truncate text-[10px] text-[#71717A] sm:block">
              {t.portalSubtitle}
            </p>
          </div>
        </Link>

        <div className="flex shrink-0 items-center gap-2">
          <LanguageSwitcher compact />
          <Link
            to="/ops"
            className="hidden h-8 items-center gap-1.5 rounded-md border border-[#E5E5E0] bg-white px-3 text-[12px] font-medium whitespace-nowrap text-[#111113] transition hover:bg-[#F7F7F5] sm:inline-flex"
          >
            {t.opsLink}
            <ExternalLink className="h-3 w-3 text-[#71717A]" />
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-[1200px] px-5 py-6">
        {banner && (
          <div
            className={`fade-in mb-4 flex items-center justify-between rounded-md border px-3.5 py-2 text-[12px] ${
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

        <div className="grid gap-6 lg:grid-cols-12 lg:items-start">
          <aside className="space-y-4 lg:col-span-5">
            <div className="rounded-lg border border-[#E5E5E0] bg-white p-3.5">
              <p className="text-[12px] font-semibold text-[#111113]">{t.languageLabel}</p>
              <p className="mt-1 text-[11px] text-[#71717A]">{t.languageNote}</p>
            </div>

            {showBuilder ? (
              <form
                onSubmit={(e) => void handleSaveProfile(e)}
                className="space-y-3 rounded-lg border border-[#E5E5E0] bg-white p-4"
              >
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setShowBuilder(false)}
                    className="inline-flex cursor-pointer items-center gap-1 text-[12px] font-medium text-[#52525B] hover:text-[#111113]"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    {t.backToProfiles}
                  </button>
                  <span className="text-[11px] font-semibold text-[#111113]">
                    {editingProfileId ? t.editProfile : t.newCustomProfile}
                  </span>
                </div>

                {formError && (
                  <div className="rounded-md border border-[#FECDCA] bg-[#FEF3F2] px-3 py-2 text-[12px] text-[#B42318]">
                    {formError}
                  </div>
                )}

                <div className="grid gap-2.5 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="prof-title"
                      className="mb-1 block text-[11px] font-medium text-[#52525B]"
                    >
                      {t.profileNameLabel}
                    </label>
                    <input
                      id="prof-title"
                      name="title"
                      type="text"
                      required
                      value={form.title}
                      onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                      placeholder={t.profileNamePlaceholder}
                      className="h-8 w-full rounded-md border border-[#E5E5E0] bg-white px-2.5 text-[12px] focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="prof-name"
                      className="mb-1 block text-[11px] font-medium text-[#52525B]"
                    >
                      {t.customerNameLabel}
                    </label>
                    <input
                      id="prof-name"
                      name="customer_name"
                      type="text"
                      required
                      value={form.customer_name}
                      onChange={(e) => setForm((f) => ({ ...f, customer_name: e.target.value }))}
                      placeholder={t.customerNamePlaceholder}
                      className="h-8 w-full rounded-md border border-[#E5E5E0] bg-white px-2.5 text-[12px] focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="prof-phone"
                      className="mb-1 block text-[11px] font-medium text-[#52525B]"
                    >
                      {t.phoneLabel}
                    </label>
                    <input
                      id="prof-phone"
                      name="phone"
                      type="text"
                      value={form.phone ?? ''}
                      onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                      placeholder={t.phonePlaceholder}
                      className="font-mono-code h-8 w-full rounded-md border border-[#E5E5E0] bg-white px-2.5 text-[12px] focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="prof-brand"
                      className="mb-1 block text-[11px] font-medium text-[#52525B]"
                    >
                      {t.brandLabel}
                    </label>
                    <select
                      id="prof-brand"
                      name="brand"
                      value={form.brand}
                      onChange={(e) => setForm((f) => ({ ...f, brand: e.target.value }))}
                      className="h-8 w-full rounded-md border border-[#E5E5E0] bg-white px-2 text-[12px] focus:border-[#1D4ED8] focus:outline-none"
                    >
                      {PILOT_BRANDS.map((b) => (
                        <option key={b} value={b}>
                          {b}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="prof-item"
                      className="mb-1 block text-[11px] font-medium text-[#52525B]"
                    >
                      {t.orderItemLabel}
                    </label>
                    <input
                      id="prof-item"
                      name="item_name"
                      type="text"
                      value={form.item_name}
                      onChange={(e) => setForm((f) => ({ ...f, item_name: e.target.value }))}
                      className="h-8 w-full rounded-md border border-[#E5E5E0] bg-white px-2.5 text-[12px] focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="prof-cod"
                      className="mb-1 block text-[11px] font-medium text-[#52525B]"
                    >
                      {t.codAmountLabel}
                    </label>
                    <input
                      id="prof-cod"
                      name="cod_amount"
                      type="number"
                      min={1}
                      value={form.cod_amount}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, cod_amount: Number(e.target.value) || 599 }))
                      }
                      className="font-mono-code h-8 w-full rounded-md border border-[#E5E5E0] bg-white px-2.5 text-[12px] focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="prof-line1"
                      className="mb-1 block text-[11px] font-medium text-[#52525B]"
                    >
                      {t.streetAddressLabel}
                    </label>
                    <input
                      id="prof-line1"
                      name="line1"
                      type="text"
                      value={form.address.line1}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          address: { ...f.address, line1: e.target.value },
                        }))
                      }
                      placeholder={t.streetAddressPlaceholder}
                      className="h-8 w-full rounded-md border border-[#E5E5E0] bg-white px-2.5 text-[12px] focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="prof-landmark"
                      className="mb-1 block text-[11px] font-medium text-[#52525B]"
                    >
                      {t.landmarkLabel}
                    </label>
                    <input
                      id="prof-landmark"
                      name="landmark"
                      type="text"
                      value={form.address.landmark}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          address: { ...f.address, landmark: e.target.value },
                        }))
                      }
                      placeholder={t.landmarkPlaceholder}
                      className="h-8 w-full rounded-md border border-[#E5E5E0] bg-white px-2.5 text-[12px] focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="prof-city"
                      className="mb-1 block text-[11px] font-medium text-[#52525B]"
                    >
                      {t.cityLabel}
                    </label>
                    <input
                      id="prof-city"
                      name="city"
                      type="text"
                      value={form.address.city}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          address: { ...f.address, city: e.target.value },
                        }))
                      }
                      placeholder={t.cityPlaceholder}
                      className="h-8 w-full rounded-md border border-[#E5E5E0] bg-white px-2.5 text-[12px] focus:border-[#1D4ED8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <div className="mb-1 flex items-center justify-between gap-1">
                      <label
                        htmlFor="prof-pincode"
                        className="text-[11px] font-medium text-[#52525B]"
                      >
                        {t.pincodeLabel}
                      </label>
                      {pinChecking && <span className="text-[10px] text-[#71717A]">{common.checking}</span>}
                      {!pinChecking && pinCheck && (
                        <span
                          className={`font-mono-code inline-flex items-center gap-0.5 text-[10px] font-medium ${
                            pinCheck.serviceable ? 'text-[#067647]' : 'text-[#B42318]'
                          }`}
                        >
                          {pinCheck.serviceable ? (
                            <Check className="h-3 w-3" />
                          ) : (
                            <XCircle className="h-3 w-3" />
                          )}
                          {pinCheck.pincode}{' '}
                          {pinCheck.serviceable ? t.serviceableShort : t.unserviceableShort}
                        </span>
                      )}
                    </div>
                    <input
                      id="prof-pincode"
                      name="pincode"
                      type="text"
                      autoComplete="postal-code"
                      maxLength={6}
                      value={form.address.pincode}
                      onChange={(e) => {
                        const nextPin = e.target.value.replace(/\D/g, '')
                        const catalogMatch = pincodes.serviceable.find((p) => p.pincode === nextPin)
                        setPinCheck(null)
                        setFormError(null)
                        setForm((f) => ({
                          ...f,
                          address: {
                            ...f.address,
                            pincode: nextPin,
                            city: f.address.city.trim() || !catalogMatch ? f.address.city : catalogMatch.city,
                          },
                        }))
                      }}
                      placeholder="560038"
                      className="font-mono-code h-8 w-full rounded-md border border-[#E5E5E0] bg-white px-2.5 text-[12px] focus:border-[#1D4ED8] focus:outline-none"
                    />
                    {!pinChecking && pinCheck && (
                      <p
                        className={`mt-1 text-[10px] font-medium ${
                          pinCheck.serviceable ? 'text-[#067647]' : 'text-[#B42318]'
                        }`}
                      >
                        {pinCheck.serviceable
                          ? t.tmsVerifiedHint(pinCheck.pincode)
                          : t.unserviceableBlockError(pinCheck.pincode)}
                      </p>
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex flex-wrap gap-1">
                    {filteredPincodes.slice(0, 6).map((opt) => (
                      <button
                        key={opt.pincode}
                        type="button"
                        onClick={() => {
                          setPinCheck(null)
                          setFormError(null)
                          setForm((f) => ({
                            ...f,
                            address: { ...f.address, city: opt.city, pincode: opt.pincode },
                          }))
                        }}
                        className="cursor-pointer rounded-md border border-[#ABEFC6] bg-[#ECFDF3] px-1.5 py-0.5 text-[10px] font-medium text-[#067647]"
                      >
                        <span className="font-mono-code">{opt.pincode}</span> {opt.city}
                      </button>
                    ))}
                  </div>
                  {pincodes.unserviceable_samples.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1 text-[10px] text-[#71717A]">
                      <span>{t.testUnserviceableHint}</span>
                      {pincodes.unserviceable_samples.map((opt) => (
                        <button
                          key={opt.pincode}
                          type="button"
                          onClick={() => {
                            setPinCheck(null)
                            setFormError(null)
                            setForm((f) => ({
                              ...f,
                              address: { ...f.address, city: opt.city, pincode: opt.pincode },
                            }))
                          }}
                          className="font-mono-code cursor-pointer rounded-md border border-[#FECDCA] bg-[#FEF3F2] px-1.5 py-0.5 font-medium text-[#B42318]"
                        >
                          {opt.pincode}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={busy || isProfilePinBlocked}
                  className="h-9 w-full cursor-pointer rounded-md bg-[#1D4ED8] text-[12px] font-semibold text-white hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {busy ? common.saving : t.saveProfile}
                </button>
              </form>
            ) : (
              <div className="space-y-3 rounded-lg border border-[#E5E5E0] bg-white p-4">
                <div className="flex items-center justify-between">
                  <p className="text-[12px] font-semibold text-[#111113]">
                    {t.selectScenarioProfile}
                  </p>
                  <span className="font-mono-code text-[10px] text-[#71717A]">
                    {t.profilesCount(profiles.length)}
                  </span>
                </div>

                {profilesLoading ? (
                  <div className="space-y-2">
                    {Array.from({ length: 3 }).map((_, idx) => (
                      <div key={idx} className="h-14 animate-pulse rounded-md bg-[#F2F2EE]" />
                    ))}
                  </div>
                ) : (
                  <div className="grid gap-2">
                    {profiles.map((profile) => {
                      const selected = activeProfile?.id === profile.id
                      return (
                        <div
                          key={profile.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => selectProfile(profile)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault()
                              selectProfile(profile)
                            }
                          }}
                          className={`flex cursor-pointer items-center justify-between gap-2 rounded-md border px-3 py-2.5 text-left transition ${
                            selected
                              ? 'border-[#1D4ED8] bg-[#EFF6FF]'
                              : 'border-[#E5E5E0] bg-white hover:bg-[#F7F7F5]'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <BrandAvatar brand={profile.brand} size="sm" />
                            <div className="min-w-0">
                              <p className="truncate text-[12px] font-semibold text-[#111113]">
                                {getProfileTitle(profile)}
                              </p>
                              <p className="truncate text-[11px] text-[#52525B]">
                                {profile.brand} · {profile.item_name} · ₹{profile.cod_amount}
                              </p>
                            </div>
                          </div>
                          <div
                            className="flex shrink-0 items-center gap-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              aria-label={t.editProfileAria}
                              onClick={() => openEditForm(profile)}
                              className="cursor-pointer rounded p-1 text-[#71717A] hover:bg-white hover:text-[#111113]"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            {!profile.is_preset && (
                              <button
                                type="button"
                                aria-label={t.deleteProfileAria}
                                onClick={() => void handleDeleteProfile(profile)}
                                className="cursor-pointer rounded p-1 text-[#71717A] hover:bg-[#FEF3F2] hover:text-[#B42318]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>
                      )
                    })}

                    <button
                      type="button"
                      onClick={openCreateForm}
                      className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-[#D4D4CE] bg-[#F7F7F5] py-2.5 text-[12px] font-medium text-[#52525B] transition hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {t.createCustomProfile}
                    </button>
                  </div>
                )}

                <div className="space-y-2.5 border-t border-[#E5E5E0] pt-3">
                  <div>
                    <label
                      htmlFor="chat-reason-select"
                      className="mb-1 block text-[11px] font-medium text-[#52525B]"
                    >
                      {t.failureReasonLabel}
                    </label>
                    <select
                      id="chat-reason-select"
                      name="reason_code"
                      value={reasonCode}
                      onChange={(e) => {
                        setReasonCode(e.target.value)
                        setSelectedScenarioId(null)
                      }}
                      className="h-8 w-full rounded-md border border-[#E5E5E0] bg-white px-2.5 text-[12px] text-[#111113] focus:border-[#1D4ED8] focus:outline-none"
                    >
                      {ALL_REASONS.map((r) => (
                        <option key={r} value={r}>
                          {getReasonLabel(r, language)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {t.quickScenarios.map((sc) => {
                      const active = selectedScenarioId === sc.id
                      return (
                        <button
                          key={sc.id}
                          type="button"
                          onClick={() => {
                            setSelectedScenarioId(active ? null : sc.id)
                            setReasonCode(sc.reason)
                          }}
                          className={`cursor-pointer rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                            active
                              ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1E40AF]'
                              : 'border-[#E5E5E0] bg-[#F7F7F5] text-[#52525B] hover:text-[#111113]'
                          }`}
                        >
                          {sc.label}
                        </button>
                      )
                    })}
                  </div>

                  <button
                    type="button"
                    disabled={busy || !activeProfile}
                    onClick={() => void handleStartConversation()}
                    className="flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#1D4ED8] px-4 text-[13px] font-semibold text-white transition hover:bg-[#1E40AF] disabled:opacity-50"
                  >
                    {busy ? t.starting : `${t.startConversation} (${getLanguageLabel(language, language)})`}
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {conversation && (
              <div className="space-y-2.5 rounded-lg border border-[#E5E5E0] bg-white p-4 text-[12px]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <p className="font-mono-code text-[10px] font-semibold tracking-[0.06em] text-[#71717A] uppercase">
                      {t.liveTmsReceipt}
                    </p>
                    <StatusPill status={conversation.shipment_status} />
                  </div>
                  <button
                    type="button"
                    onClick={() => (editingDetails ? setEditingDetails(false) : openDetailsEditor())}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-2 py-1 text-[11px] font-medium text-[#111113] transition hover:border-[#1D4ED8] hover:text-[#1D4ED8]"
                  >
                    <Pencil className="h-3 w-3" />
                    {editingDetails ? t.closeEditorBtn : t.editDetailsBtn}
                  </button>
                </div>

                {editingDetails ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      void handleSaveConversationDetails(false)
                    }}
                    className="space-y-2.5 rounded-md border border-[#E5E5E0] bg-[#F7F7F5] p-3"
                  >
                    <p className="text-[11px] font-semibold text-[#111113]">
                      {t.editActiveDetailsTitle}
                    </p>
                    {detailsError && (
                      <div className="rounded-md border border-[#FECDCA] bg-[#FEF3F2] px-2.5 py-1.5 text-[11px] text-[#B42318]">
                        {detailsError}
                      </div>
                    )}
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div>
                        <label
                          htmlFor="chat-edit-name"
                          className="mb-1 block text-[10px] font-medium text-[#52525B]"
                        >
                          {t.customerNameLabel}
                        </label>
                        <input
                          id="chat-edit-name"
                          name="customer_name"
                          type="text"
                          autoComplete="name"
                          value={detailsName}
                          onChange={(e) => setDetailsName(e.target.value)}
                          placeholder={t.customerNamePlaceholder}
                          className="h-8 w-full rounded-md border border-[#E5E5E0] bg-white px-2.5 text-[12px] focus:border-[#1D4ED8] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="chat-edit-phone"
                          className="mb-1 block text-[10px] font-medium text-[#52525B]"
                        >
                          {t.phoneLabel}
                        </label>
                        <input
                          id="chat-edit-phone"
                          name="phone"
                          type="text"
                          autoComplete="tel"
                          value={detailsPhone}
                          onChange={(e) => setDetailsPhone(e.target.value)}
                          placeholder={t.phonePlaceholder}
                          className="font-mono-code h-8 w-full rounded-md border border-[#E5E5E0] bg-white px-2.5 text-[12px] focus:border-[#1D4ED8] focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label
                          htmlFor="chat-edit-line1"
                          className="mb-1 block text-[10px] font-medium text-[#52525B]"
                        >
                          {t.streetAddressLabel}
                        </label>
                        <input
                          id="chat-edit-line1"
                          name="line1"
                          type="text"
                          autoComplete="street-address"
                          value={detailsLine1}
                          onChange={(e) => setDetailsLine1(e.target.value)}
                          placeholder={t.streetAddressPlaceholder}
                          className="h-8 w-full rounded-md border border-[#E5E5E0] bg-white px-2.5 text-[12px] focus:border-[#1D4ED8] focus:outline-none"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label
                          htmlFor="chat-edit-landmark"
                          className="mb-1 block text-[10px] font-medium text-[#52525B]"
                        >
                          {t.landmarkLabel}
                        </label>
                        <input
                          id="chat-edit-landmark"
                          name="landmark"
                          type="text"
                          autoComplete="off"
                          value={detailsLandmark}
                          onChange={(e) => setDetailsLandmark(e.target.value)}
                          placeholder={t.landmarkPlaceholder}
                          className="h-8 w-full rounded-md border border-[#E5E5E0] bg-white px-2.5 text-[12px] focus:border-[#1D4ED8] focus:outline-none"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="chat-edit-city"
                          className="mb-1 block text-[10px] font-medium text-[#52525B]"
                        >
                          {t.cityLabel} *
                        </label>
                        <input
                          id="chat-edit-city"
                          name="city"
                          type="text"
                          autoComplete="address-level2"
                          value={detailsCity}
                          onChange={(e) => {
                            setDetailsCity(e.target.value)
                            setDetailsError(null)
                          }}
                          placeholder={t.cityPlaceholder}
                          className="h-8 w-full rounded-md border border-[#E5E5E0] bg-white px-2.5 text-[12px] focus:border-[#1D4ED8] focus:outline-none"
                        />
                      </div>
                      <div>
                        <div className="mb-1 flex items-center justify-between gap-1">
                          <label
                            htmlFor="chat-edit-pincode"
                            className="text-[10px] font-medium text-[#52525B]"
                          >
                            {t.pincodeLabel}
                          </label>
                          {detailsPinChecking && (
                            <span className="text-[10px] text-[#71717A]">{common.checking}</span>
                          )}
                          {!detailsPinChecking && detailsPinCheck && (
                            <span
                              className={`font-mono-code inline-flex items-center gap-0.5 text-[10px] font-medium ${
                                detailsPinCheck.serviceable ? 'text-[#067647]' : 'text-[#B42318]'
                              }`}
                            >
                              {detailsPinCheck.serviceable ? (
                                <Check className="h-3 w-3" />
                              ) : (
                                <XCircle className="h-3 w-3" />
                              )}
                              {detailsPinCheck.pincode}{' '}
                              {detailsPinCheck.serviceable
                                ? t.serviceableShort
                                : t.unserviceableShort}
                            </span>
                          )}
                        </div>
                        <input
                          id="chat-edit-pincode"
                          name="pincode"
                          type="text"
                          autoComplete="postal-code"
                          maxLength={6}
                          value={detailsPincode}
                          onChange={(e) => {
                            const nextPin = e.target.value.replace(/\D/g, '')
                            const catalogMatch = pincodes.serviceable.find(
                              (p) => p.pincode === nextPin,
                            )
                            setDetailsPinCheck(null)
                            setDetailsError(null)
                            setDetailsPincode(nextPin)
                            if (catalogMatch && !detailsCity.trim()) {
                              setDetailsCity(catalogMatch.city)
                            }
                          }}
                          placeholder="560038"
                          className="font-mono-code h-8 w-full rounded-md border border-[#E5E5E0] bg-white px-2.5 text-[12px] focus:border-[#1D4ED8] focus:outline-none"
                        />
                        {!detailsPinChecking && detailsPinCheck && (
                          <p
                            className={`mt-1 text-[10px] font-medium ${
                              detailsPinCheck.serviceable ? 'text-[#067647]' : 'text-[#B42318]'
                            }`}
                          >
                            {detailsPinCheck.serviceable
                              ? t.tmsVerifiedHint(detailsPinCheck.pincode)
                              : t.unserviceableBlockError(detailsPinCheck.pincode)}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex flex-wrap gap-1">
                        {filteredDetailsPincodes.slice(0, 6).map((opt) => (
                          <button
                            key={opt.pincode}
                            type="button"
                            onClick={() => {
                              setDetailsPinCheck(null)
                              setDetailsError(null)
                              setDetailsCity(opt.city)
                              setDetailsPincode(opt.pincode)
                            }}
                            className="cursor-pointer rounded-md border border-[#ABEFC6] bg-[#ECFDF3] px-1.5 py-0.5 text-[10px] font-medium text-[#067647]"
                          >
                            <span className="font-mono-code">{opt.pincode}</span> {opt.city}
                          </button>
                        ))}
                      </div>
                      {pincodes.unserviceable_samples.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1 text-[10px] text-[#71717A]">
                          <span>{t.testUnserviceableHint}</span>
                          {pincodes.unserviceable_samples.map((opt) => (
                            <button
                              key={opt.pincode}
                              type="button"
                              onClick={() => {
                                setDetailsPinCheck(null)
                                setDetailsError(null)
                                setDetailsCity(opt.city)
                                setDetailsPincode(opt.pincode)
                              }}
                              className="font-mono-code cursor-pointer rounded-md border border-[#FECDCA] bg-[#FEF3F2] px-1.5 py-0.5 font-medium text-[#B42318]"
                            >
                              {opt.pincode}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {linkedConvProfile && (
                      <label
                        htmlFor="chat-edit-sync"
                        className="flex cursor-pointer items-center gap-1.5 text-[11px] text-[#52525B]"
                      >
                        <input
                          id="chat-edit-sync"
                          name="sync_profile"
                          type="checkbox"
                          checked={syncSavedProfile}
                          onChange={(e) => setSyncSavedProfile(e.target.checked)}
                          className="accent-[#1D4ED8]"
                        />
                        {t.syncProfileCheckbox} ({getProfileTitle(linkedConvProfile)})
                      </label>
                    )}

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="submit"
                        disabled={detailsBusy || isDetailsPinBlocked}
                        className="h-8 flex-1 cursor-pointer rounded-md bg-[#1D4ED8] px-3 text-[11px] font-semibold text-white hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        {detailsBusy ? common.saving : t.saveDetailsBtn}
                      </button>
                      <button
                        type="button"
                        disabled={
                          detailsBusy ||
                          isDetailsPinBlocked ||
                          conversation.opted_out ||
                          (!detailsLine1.trim() && !detailsPincode.trim())
                        }
                        onClick={() => void handleSaveConversationDetails(true)}
                        className="h-8 flex-1 cursor-pointer rounded-md border border-[#1D4ED8] bg-white px-3 text-[11px] font-semibold text-[#1D4ED8] hover:bg-[#EFF6FF] disabled:cursor-not-allowed disabled:opacity-45"
                      >
                        {t.saveAndShareAddressBtn}
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="divide-y divide-[#F2F2EE]">
                    <div className="flex justify-between gap-2 py-1.5">
                      <span className="text-[#71717A]">{t.awbLabel}</span>
                      <span className="font-mono-code font-medium text-[#111113]">
                        {conversation.awb}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2 py-1.5">
                      <span className="text-[#71717A]">{t.customerFieldLabel}</span>
                      <span className="text-right font-medium text-[#111113]">
                        {conversation.customer_name ?? activeProfile?.customer_name ?? '—'}
                      </span>
                    </div>
                    {(conversation.phone ?? activeProfile?.phone) && (
                      <div className="flex justify-between gap-2 py-1.5">
                        <span className="text-[#71717A]">{t.phoneLabel}</span>
                        <span className="font-mono-code font-medium text-[#111113]">
                          {conversation.phone ?? activeProfile?.phone}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between gap-2 py-1.5">
                      <span className="shrink-0 text-[#71717A]">{t.addressFieldLabel}</span>
                      <span className="text-right text-[#111113]">
                        {[
                          conversation.address.line1,
                          conversation.address.landmark,
                          conversation.address.city,
                          conversation.address.pincode,
                        ]
                          .filter(Boolean)
                          .join(', ') || t.noAddressSet}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2 py-1.5">
                      <span className="text-[#71717A]">{t.languageFieldLabel}</span>
                      <span className="font-medium text-[#111113]">
                        {getLanguageLabel(conversation.language, language)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-2 py-1.5">
                      <span className="text-[#71717A]">{t.issueLabel}</span>
                      <span className="font-medium text-[#111113]">
                        {getReasonLabel(conversation.reason_code, language)}
                      </span>
                    </div>
                  </div>
                )}

                <Link
                  to="/ops"
                  className="inline-flex items-center gap-1 pt-0.5 text-[12px] font-medium text-[#1D4ED8] hover:underline"
                >
                  {t.inspectInOps}
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
            )}

            {recentAwbs.length > 1 && (
              <div className="rounded-lg border border-[#E5E5E0] bg-white p-3">
                <p className="mb-2 text-[11px] font-semibold text-[#52525B]">{t.recentTestChats}</p>
                <div className="space-y-1">
                  {recentAwbs.map((item) => (
                    <button
                      key={item.awb}
                      type="button"
                      onClick={() => setConversation(item)}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-md px-2.5 py-1.5 text-[11px] ${
                        conversation?.awb === item.awb
                          ? 'bg-[#EFF6FF] text-[#1E40AF]'
                          : 'text-[#52525B] hover:bg-[#F7F7F5]'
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

          <section className="flex justify-center lg:col-span-7">
            <div className="flex h-[650px] w-full max-w-[460px] flex-col overflow-hidden rounded-lg border border-[#D4D4CE] bg-white shadow-sm">
              <div className="flex items-center justify-between gap-2 border-b border-[#E5E5E0] bg-[#075E54] px-4 py-3 text-white">
                <div className="flex min-w-0 items-center gap-2.5">
                  <BrandAvatar brand={conversation?.brand ?? activeProfile?.brand} size="md" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1">
                      <p className="truncate text-[13px] font-semibold">
                        {conversation?.brand ?? activeProfile?.brand ?? 'Dellivery'} {t.supportSuffix}
                      </p>
                      <BadgeCheck className="h-3.5 w-3.5 shrink-0 text-[#86EFAC]" />
                    </div>
                    <p className="font-mono-code truncate text-[10px] text-white/80">
                      {conversation
                        ? `${conversation.customer_name ?? activeProfile?.customer_name ?? conversation.awb} · ${getLanguageLabel(conversation.language, language)}`
                        : activeProfile
                          ? `${activeProfile.customer_name} · ${t.readyStatus}`
                          : t.officialBusinessAccount}
                    </p>
                  </div>
                </div>

                {conversation && (
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        editingDetails ? setEditingDetails(false) : openDetailsEditor()
                      }
                      title={t.editDetailsBtn}
                      aria-label={t.editDetailsBtn}
                      className="inline-flex cursor-pointer items-center justify-center rounded-md bg-white/15 p-1.5 text-white hover:bg-white/25"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      disabled={busy || conversation.opted_out}
                      onClick={() => void handleReminder()}
                      title={t.remindTitle}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-white/15 px-2 py-1 text-[10px] font-medium whitespace-nowrap text-white hover:bg-white/25 disabled:opacity-50"
                    >
                      <Bell className="h-3 w-3" />
                      {t.remindBtn}
                    </button>
                  </div>
                )}
              </div>

              <div className="whatsapp-canvas flex-1 space-y-2.5 overflow-y-auto px-4 py-4">
                {!conversation ? (
                  <div className="mx-auto mt-10 max-w-[320px] rounded-lg border border-[#E5E5E0] bg-white p-5 text-center shadow-2xs">
                    <p className="font-display text-[15px] font-semibold text-[#111113]">
                      {activeProfile ? getProfileTitle(activeProfile) : t.chooseProfileTitle}
                    </p>
                    {activeProfile && (
                      <>
                        <p className="mt-1 text-[12px] text-[#52525B]">
                          {getProfilePurpose(activeProfile)}
                        </p>
                        <div className="mt-3 space-y-1 rounded-md border border-[#E5E5E0] bg-[#F7F7F5] p-2.5 text-left text-[11px]">
                          <div className="flex justify-between gap-2">
                            <span className="text-[#71717A]">{t.orderLabel}</span>
                            <span className="text-right font-medium text-[#111113]">
                              {activeProfile.brand} · {activeProfile.item_name}
                            </span>
                          </div>
                          <div className="flex justify-between gap-2">
                            <span className="text-[#71717A]">{t.amountLabel}</span>
                            <span className="font-mono-code font-medium text-[#111113]">
                              ₹{activeProfile.cod_amount} {t.codSuffix}
                            </span>
                          </div>
                          {activeProfile.address.pincode && (
                            <div className="flex justify-between gap-2">
                              <span className="text-[#71717A]">{t.cityPinLabel}</span>
                              <span className="font-mono-code font-medium text-[#111113]">
                                {activeProfile.address.city} {activeProfile.address.pincode}
                              </span>
                            </div>
                          )}
                        </div>
                        {activeProfile.preferred_language !== language && (
                          <button
                            type="button"
                            onClick={() => setLanguage(activeProfile.preferred_language)}
                            className="mt-2.5 w-full cursor-pointer rounded-md border border-[#BFDBFE] bg-[#EFF6FF] px-2 py-1 text-[11px] font-medium text-[#1E40AF]"
                          >
                            {t.switchProfileLang(
                              getLanguageLabel(activeProfile.preferred_language, language),
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleStartConversation()}
                          className="mt-3 inline-flex h-9 w-full cursor-pointer items-center justify-center gap-1.5 rounded-md bg-[#1D4ED8] text-[12px] font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-50"
                        >
                          {busy ? t.starting : t.startDeliveryChat}
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                ) : (
                  <>
                    <div className="flex justify-center">
                      <span className="rounded-md bg-[#FFF5C2] px-2.5 py-1 text-[10px] font-medium text-[#52525B] shadow-2xs">
                        {getReasonLabel(conversation.reason_code, language)}
                      </span>
                    </div>

                    {conversation.messages.map((msg) => {
                      const isCustomer = msg.role === 'customer'
                      const isHuman = msg.role === 'ops_human'
                      return (
                        <div
                          key={msg.id}
                          className={`bubble-in flex ${isCustomer ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[85%] rounded-lg px-3 py-2 text-[13px] leading-snug shadow-2xs ${
                              isCustomer
                                ? 'rounded-tr-none border border-[#C6E8BF] bg-[#D9FDD3] text-[#111113]'
                                : isHuman
                                  ? 'rounded-tl-none border border-[#FEDF89] bg-[#FFFAEB] text-[#111113]'
                                  : 'rounded-tl-none border border-[#E5E5E0] bg-white text-[#111113]'
                            }`}
                          >
                            {isHuman && (
                              <p className="mb-0.5 text-[10px] font-semibold text-[#B54708]">
                                {t.supportAgentTag}
                              </p>
                            )}
                            <p className="whitespace-pre-wrap">{msg.content}</p>
                            <p className="font-mono-code mt-1 text-right text-[9px] text-[#71717A]">
                              {new Date(msg.created_at).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                          </div>
                        </div>
                      )
                    })}

                    {pendingMessage && (
                      <>
                        <div className="bubble-in flex justify-end">
                          <div className="max-w-[85%] rounded-lg rounded-tr-none border border-[#C6E8BF] bg-[#D9FDD3] px-3 py-2 text-[13px] text-[#111113] opacity-80">
                            {pendingMessage}
                          </div>
                        </div>
                        <div className="bubble-in flex justify-start">
                          <div className="rounded-lg rounded-tl-none border border-[#E5E5E0] bg-white px-3 py-2 text-[12px] text-[#71717A]">
                            <span className="animate-pulse">{t.typingIndicator}</span>
                          </div>
                        </div>
                      </>
                    )}

                    {conversation.opted_out && (
                      <div className="flex justify-center">
                        <span className="rounded-md border border-[#E4E4E7] bg-white px-3 py-1 text-center text-[11px] font-medium text-[#3F3F46]">
                          {t.optedOutBanner}
                        </span>
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </>
                )}
              </div>

              {conversation && !conversation.opted_out && activeScenario && (
                <div className="flex flex-wrap gap-1 border-t border-[#E5E5E0] bg-[#F7F7F5] px-3 py-2">
                  {activeScenario.chips.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setChatText(chip)}
                      className="cursor-pointer rounded-md border border-[#E5E5E0] bg-white px-2 py-1 text-[11px] text-[#111113] hover:border-[#1D4ED8]"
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
                className="relative flex items-center gap-2 border-t border-[#E5E5E0] bg-[#F2F2EE] p-2.5"
              >
                <div ref={popoverRef} className="relative">
                  <button
                    type="button"
                    aria-label={t.serviceablePincodesAria}
                    onClick={() => setPinPopoverOpen((v) => !v)}
                    className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md border border-[#D4D4CE] bg-white text-[#52525B] hover:text-[#1D4ED8]"
                  >
                    <MapPin className="h-4 w-4" />
                  </button>
                  {pinPopoverOpen && (
                    <div className="fade-in absolute bottom-11 left-0 z-40 w-72 rounded-lg border border-[#D4D4CE] bg-white p-3 shadow-md">
                      <div className="mb-2 flex items-center justify-between">
                        <p className="text-[12px] font-semibold text-[#111113]">
                          {t.serviceablePincodesTitle}
                        </p>
                        <button
                          type="button"
                          aria-label={t.closePincodesAria}
                          onClick={() => setPinPopoverOpen(false)}
                          className="cursor-pointer text-[#71717A] hover:text-[#111113]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1">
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
                            className="cursor-pointer rounded-md border border-[#ABEFC6] bg-[#ECFDF3] px-1.5 py-0.5 text-[10px] font-medium text-[#067647]"
                          >
                            <span className="font-mono-code">{opt.pincode}</span> {opt.city}
                          </button>
                        ))}
                      </div>
                      <div className="mt-2.5 flex gap-1.5 border-t border-[#E5E5E0] pt-2.5">
                        <label htmlFor="quick-pin-input" className="sr-only">
                          {t.checkPincodeAria}
                        </label>
                        <input
                          id="quick-pin-input"
                          name="quick_pincode"
                          type="text"
                          maxLength={6}
                          value={quickPinInput}
                          onChange={(e) => setQuickPinInput(e.target.value.replace(/\D/g, ''))}
                          placeholder={t.sixDigitPincodePlaceholder}
                          className="font-mono-code h-7 min-w-0 flex-1 rounded-md border border-[#E5E5E0] bg-white px-2 text-[11px]"
                        />
                        <button
                          type="button"
                          onClick={() => void handleQuickPinCheck()}
                          className="h-7 cursor-pointer rounded-md bg-[#111113] px-2.5 text-[11px] font-medium text-white"
                        >
                          {common.check}
                        </button>
                      </div>
                      {quickPinResult && (
                        <p
                          className={`mt-1.5 text-[11px] font-medium ${
                            quickPinResult.serviceable ? 'text-[#067647]' : 'text-[#B42318]'
                          }`}
                        >
                          {quickPinResult.pincode}:{' '}
                          {quickPinResult.serviceable
                            ? t.serviceableLabel
                            : quickPinResult.reason ?? t.notServiceableLabel}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <label htmlFor="customer-chat-input" className="sr-only">
                  {t.customerMessageAria}
                </label>
                <input
                  id="customer-chat-input"
                  name="chat_message"
                  type="text"
                  disabled={isInputDisabled}
                  value={chatText}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder={
                    !conversation
                      ? t.startChatFirstPlaceholder
                      : conversation.opted_out
                        ? t.optedOutPlaceholder
                        : t.messagePlaceholder
                  }
                  className="h-9 min-w-0 flex-1 rounded-md border border-[#D4D4CE] bg-white px-3 text-[13px] text-[#111113] placeholder-[#A1A1AA] focus:border-[#1D4ED8] focus:outline-none disabled:cursor-not-allowed disabled:bg-[#F7F7F5]"
                />
                <button
                  type="submit"
                  aria-label={t.sendMessageAria}
                  disabled={busy || isInputDisabled || !chatText.trim()}
                  className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-md bg-[#1D4ED8] text-white transition hover:bg-[#1E40AF] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          </section>
        </div>
      </main>
    </div>
  )
}
