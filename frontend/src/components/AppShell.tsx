import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  CheckCircle2,
  ExternalLink,
  LayoutDashboard,
  LogIn,
  LogOut,
  MessageSquare,
  ScrollText,
  ShieldCheck,
  SlidersHorizontal,
  User,
  Wrench,
} from 'lucide-react'
import { calibrateLlmQuota, fetchHealth, fetchLlmQuota } from '../api'
import { useAuth } from '../context/useAuth'
import { useLanguage } from '../context/useLanguage'
import { UI_STRINGS } from '../i18n'
import type { HealthResponse, LLMQuotaStatus } from '../types'
import LanguageSwitcher from './LanguageSwitcher'

export default function AppShell() {
  const location = useLocation()
  const { user, logout } = useAuth()
  const { language } = useLanguage()
  const strings = UI_STRINGS[language]
  const t = strings.nav
  const common = strings.common

  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [quota, setQuota] = useState<LLMQuotaStatus | null>(null)
  const [quotaOpen, setQuotaOpen] = useState(false)
  const [calValue, setCalValue] = useState('')
  const [calBusy, setCalBusy] = useState(false)

  useEffect(() => {
    void fetchHealth().then(setHealth).catch(() => setHealth(null))
    void fetchLlmQuota().then(setQuota).catch(() => null)
  }, [])

  useEffect(() => {
    const id = window.setInterval(() => {
      void fetchLlmQuota().then(setQuota).catch(() => null)
    }, 15000)
    return () => window.clearInterval(id)
  }, [])

  const meta = location.pathname.startsWith('/resolved-tickets/')
    ? t.pageMeta.transcript
    : location.pathname.startsWith('/resolved-tickets')
      ? t.pageMeta.tickets
      : location.pathname.startsWith('/audit')
        ? t.pageMeta.audit
        : location.pathname.startsWith('/brands')
          ? t.pageMeta.brands
          : location.pathname.startsWith('/guardrails')
            ? t.pageMeta.guardrails
            : t.pageMeta.ops

  const isOpsLocked = location.pathname.startsWith('/ops')

  const handleCalibrate = async (event: React.FormEvent) => {
    event.preventDefault()
    const parsed = Number(calValue)
    if (!Number.isFinite(parsed) || parsed < 0) return
    setCalBusy(true)
    try {
      const updated = await calibrateLlmQuota(Math.floor(parsed))
      setQuota(updated)
      setCalValue('')
      setQuotaOpen(false)
    } finally {
      setCalBusy(false)
    }
  }

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center justify-between rounded-md px-2.5 py-2 text-[13px] font-medium transition-colors ${
      isActive
        ? 'bg-[#EFF6FF] text-[#1E40AF]'
        : 'text-[#52525B] hover:bg-[#F7F7F5] hover:text-[#111113]'
    }`

  return (
    <div className="flex min-h-screen bg-[#F7F7F5] text-[#111113]">
      <aside className="hidden w-[228px] shrink-0 flex-col border-r border-[#E5E5E0] bg-white lg:sticky lg:top-0 lg:flex lg:h-screen">
        <Link
          to="/"
          className="flex h-14 items-center gap-2.5 border-b border-[#E5E5E0] px-4 transition hover:bg-[#F7F7F5]"
        >
          <span className="font-display flex h-7 w-7 items-center justify-center rounded-md bg-[#1D4ED8] text-[13px] font-bold text-white">
            D
          </span>
          <div className="min-w-0">
            <p className="font-display truncate text-[14px] font-bold tracking-tight text-[#111113]">
              Dellivery
            </p>
            <p className="font-mono-code truncate text-[10px] text-[#71717A]">{t.brandTag}</p>
          </div>
        </Link>

        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3" aria-label={t.opsNavAria}>
          <p className="mb-1.5 px-2.5 text-[10px] font-semibold tracking-[0.08em] text-[#71717A] uppercase">
            {t.operationsSection}
          </p>
          <NavLink to="/ops" className={navClass}>
            <span className="flex items-center gap-2.5">
              <LayoutDashboard className="h-4 w-4 shrink-0" />
              <span className="truncate">{t.controlTower}</span>
            </span>
          </NavLink>
          <NavLink to="/resolved-tickets" className={navClass}>
            <span className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span className="truncate">{t.resolvedTickets}</span>
            </span>
          </NavLink>
          <NavLink to="/audit" className={navClass}>
            <span className="flex items-center gap-2.5">
              <ScrollText className="h-4 w-4 shrink-0" />
              <span className="truncate">{t.auditTrail}</span>
            </span>
          </NavLink>
          <NavLink to="/brands" className={navClass}>
            <span className="flex items-center gap-2.5">
              <SlidersHorizontal className="h-4 w-4 shrink-0" />
              <span className="truncate">{t.brandPolicies}</span>
            </span>
          </NavLink>

          <div className="pt-5">
            <p className="mb-1.5 px-2.5 text-[10px] font-semibold tracking-[0.08em] text-[#71717A] uppercase">
              {t.qualityToolsSection}
            </p>
            <NavLink to="/guardrails" className={navClass}>
              <span className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                <span className="truncate">{t.guardrails}</span>
              </span>
            </NavLink>
            <NavLink to="/chat" className={navClass}>
              <span className="flex w-full items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2.5">
                  <MessageSquare className="h-4 w-4 shrink-0" />
                  <span className="truncate">{t.customerChat}</span>
                </span>
                <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
              </span>
            </NavLink>
            <NavLink to="/setup" className={navClass}>
              <span className="flex items-center gap-2.5">
                <Wrench className="h-4 w-4 shrink-0" />
                <span className="truncate">{t.developerSetup}</span>
              </span>
            </NavLink>
          </div>
        </nav>

        <div className="space-y-2 border-t border-[#E5E5E0] p-3">
          {user ? (
            <div className="flex items-center justify-between gap-2 rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-2.5 py-2 text-[12px]">
              <span className="flex min-w-0 items-center gap-1.5 text-[#111113]">
                <User className="h-3.5 w-3.5 shrink-0 text-[#1D4ED8]" />
                <span className="truncate font-medium">{user.full_name}</span>
              </span>
              <button
                type="button"
                aria-label={t.signOut}
                onClick={() => void logout()}
                className="cursor-pointer text-[#71717A] hover:text-[#111113]"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="flex items-center justify-center gap-1.5 rounded-md border border-[#E5E5E0] bg-white px-3 py-1.5 text-[12px] font-medium text-[#111113] transition hover:bg-[#F7F7F5]"
            >
              <LogIn className="h-3.5 w-3.5 text-[#52525B]" />
              {t.signIn}
            </Link>
          )}

          <div className="relative rounded-md border border-[#E5E5E0] bg-[#F7F7F5] p-2.5 text-[11px]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#52525B]">{t.apiStatus}</span>
              <span
                className={`font-medium whitespace-nowrap ${
                  health?.status === 'ok' ? 'text-[#067647]' : 'text-[#B42318]'
                }`}
              >
                {health?.status === 'ok' ? t.connected : t.offline}
              </span>
            </div>
            {quota && (
              <button
                type="button"
                onClick={() => setQuotaOpen((v) => !v)}
                className="mt-2 flex w-full cursor-pointer items-center justify-between gap-2 border-t border-[#E5E5E0] pt-2 text-left"
              >
                <span className="text-[#52525B]">{t.dailyQuota}</span>
                <span className="font-mono-code font-medium whitespace-nowrap text-[#111113]">
                  {quota.daily_remaining ?? '∞'}/{quota.daily_limit || '∞'}
                </span>
              </button>
            )}
            {quotaOpen && quota && (
              <form
                onSubmit={(e) => void handleCalibrate(e)}
                className="fade-in absolute right-0 bottom-full left-0 z-40 mb-2 rounded-lg border border-[#D4D4CE] bg-white p-3 shadow-md"
              >
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#111113]">
                    {t.adjustUsedToday}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuotaOpen(false)}
                    className="cursor-pointer text-[11px] text-[#71717A] hover:text-[#111113]"
                  >
                    {common.close}
                  </button>
                </div>
                <div className="flex gap-1.5">
                  <label htmlFor="quota-calibrate-input" className="sr-only">
                    {t.usedTodayAria}
                  </label>
                  <input
                    id="quota-calibrate-input"
                    name="daily_used"
                    type="number"
                    min={0}
                    value={calValue}
                    onChange={(e) => setCalValue(e.target.value)}
                    placeholder={String(quota.daily_used)}
                    className="font-mono-code min-w-0 flex-1 rounded-md border border-[#E5E5E0] bg-white px-2 py-1 text-[12px] text-[#111113] focus:border-[#1D4ED8] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={calBusy}
                    className="cursor-pointer rounded-md bg-[#1D4ED8] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#1E40AF] disabled:opacity-50"
                  >
                    {common.save}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-[#E5E5E0] bg-white px-4 lg:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <nav className="flex items-center gap-1 lg:hidden" aria-label={t.mobileOpsNavAria}>
              <NavLink
                to="/ops"
                className={({ isActive }) =>
                  `rounded-md px-2 py-1 text-[11px] font-medium whitespace-nowrap ${
                    isActive ? 'bg-[#EFF6FF] text-[#1E40AF]' : 'text-[#52525B]'
                  }`
                }
              >
                {t.mobileOps}
              </NavLink>
              <NavLink
                to="/resolved-tickets"
                className={({ isActive }) =>
                  `rounded-md px-2 py-1 text-[11px] font-medium whitespace-nowrap ${
                    isActive ? 'bg-[#EFF6FF] text-[#1E40AF]' : 'text-[#52525B]'
                  }`
                }
              >
                {t.mobileTickets}
              </NavLink>
              <NavLink
                to="/guardrails"
                className={({ isActive }) =>
                  `rounded-md px-2 py-1 text-[11px] font-medium whitespace-nowrap ${
                    isActive ? 'bg-[#EFF6FF] text-[#1E40AF]' : 'text-[#52525B]'
                  }`
                }
              >
                {t.mobileSafety}
              </NavLink>
              <NavLink
                to="/brands"
                className={({ isActive }) =>
                  `rounded-md px-2 py-1 text-[11px] font-medium whitespace-nowrap ${
                    isActive ? 'bg-[#EFF6FF] text-[#1E40AF]' : 'text-[#52525B]'
                  }`
                }
              >
                {t.mobileBrands}
              </NavLink>
            </nav>
            <div className="hidden min-w-0 sm:block">
              <h1 className="font-display truncate text-[15px] font-semibold text-[#111113]">
                {meta.title}
              </h1>
              <p className="hidden truncate text-[12px] text-[#71717A] md:block">{meta.subtitle}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <LanguageSwitcher compact />
            <Link
              to="/chat"
              className="hidden items-center gap-1.5 rounded-md border border-[#E5E5E0] bg-white px-2.5 py-1.5 text-[12px] font-medium whitespace-nowrap text-[#111113] transition hover:bg-[#F7F7F5] xl:inline-flex"
            >
              <MessageSquare className="h-3.5 w-3.5 text-[#52525B]" />
              {t.customerChat}
            </Link>
            <Link
              to="/workspace"
              className="hidden rounded-md bg-[#111113] px-3 py-1.5 text-[12px] font-medium whitespace-nowrap text-white transition hover:bg-[#27272A] sm:inline-flex"
            >
              {t.switchView}
            </Link>
          </div>
        </header>

        <main
          className={`mx-auto w-full flex-1 ${
            isOpsLocked ? 'max-w-[1600px] p-4' : 'max-w-[1360px] p-5 lg:p-6'
          }`}
        >
          <Outlet />
        </main>
      </div>
    </div>
  )
}
