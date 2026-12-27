import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  CheckCircle2,
  ExternalLink,
  Gauge,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  ScrollText,
  ShieldCheck,
  SlidersHorizontal,
  User,
  Wrench,
} from 'lucide-react'
import { calibrateLlmQuota, fetchHealth, fetchLlmQuota, fetchResolvedTickets } from '../api'
import { useAuth } from '../context/useAuth'
import LanguageSwitcher from './LanguageSwitcher'
import type { HealthResponse, LLMQuotaStatus } from '../types'

function pageMeta(pathname: string): { title: string; subtitle: string } {
  if (pathname.startsWith('/resolved-tickets/')) {
    return {
      title: 'Conversation Transcript',
      subtitle: 'Complete customer chat and outcome summary',
    }
  }
  if (pathname.startsWith('/resolved-tickets')) {
    return {
      title: 'Resolved Tickets',
      subtitle: 'Browse every completed conversation and delivery result',
    }
  }
  if (pathname.startsWith('/audit')) {
    return {
      title: 'Audit Trail',
      subtitle: 'Append-only event log, idempotency keys & masked payloads',
    }
  }
  if (pathname.startsWith('/brands')) {
    return {
      title: 'Brand Rules',
      subtitle: 'Tone, allowed actions, and languages per brand',
    }
  }
  return {
    title: 'Control Tower',
    subtitle: 'Monitor active delivery issues and step in anytime',
  }
}

export default function AppShell() {
  const location = useLocation()
  const { user, logout } = useAuth()
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [quota, setQuota] = useState<LLMQuotaStatus | null>(null)
  const [ticketCount, setTicketCount] = useState<number | null>(null)
  const [quotaOpen, setQuotaOpen] = useState(false)
  const [calValue, setCalValue] = useState('')
  const [calBusy, setCalBusy] = useState(false)

  useEffect(() => {
    void fetchHealth().then(setHealth).catch(() => setHealth(null))
    void fetchLlmQuota().then(setQuota).catch(() => null)
    void fetchResolvedTickets()
      .then((res) => setTicketCount(res.summary.total))
      .catch(() => null)
  }, [])

  useEffect(() => {
    const id = window.setInterval(() => {
      void fetchLlmQuota().then(setQuota).catch(() => null)
    }, 10000)
    return () => window.clearInterval(id)
  }, [])

  const meta = pageMeta(location.pathname)
  const lowQuota =
    quota !== null &&
    quota.daily_limit > 0 &&
    quota.daily_remaining !== null &&
    quota.daily_remaining / quota.daily_limit <= 0.25
  const exhausted =
    quota !== null && (quota.daily_exhausted || quota.daily_remaining === 0)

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
    `relative flex items-center justify-between rounded-[8px] px-2.5 py-2 text-[13px] font-medium transition-colors duration-150 ${
      isActive
        ? 'bg-[#1C2028] text-[#F3F4F6]'
        : 'text-[#9CA3AF] hover:bg-[#15181E] hover:text-[#F3F4F6]'
    }`

  return (
    <div className="flex min-h-screen bg-[#0A0B0E] text-[#F3F4F6]">
      <aside className="hidden w-[228px] shrink-0 flex-col border-r border-[#232730] bg-[#101216] lg:flex">
        <Link
          to="/"
          className="flex items-center gap-2.5 border-b border-[#232730] px-4 py-4 transition hover:bg-[#15181E]/60"
        >
          <span className="font-display flex h-7 w-7 items-center justify-center rounded-[7px] bg-[#F3F4F6] text-[13px] font-bold text-[#0A0B0E]">
            D
          </span>
          <div className="min-w-0">
            <p className="font-display truncate text-[13px] font-semibold tracking-tight text-[#F3F4F6]">
              Dellivery
            </p>
            <p className="truncate text-[11px] text-[#7D8596]">NDR Control Desk</p>
          </div>
        </Link>

        <nav className="flex-1 space-y-1 p-3">
          <p className="mb-1.5 px-2.5 text-[10px] font-semibold tracking-[0.08em] text-[#7D8596] uppercase">
            Workspace
          </p>
          <NavLink to="/ops" className={navClass}>
            {({ isActive }) => (
              <>
                {isActive && (
                  <span className="absolute top-1.5 bottom-1.5 left-0 w-[2px] rounded-r-full bg-[#F3F4F6]" />
                )}
                <span className="flex items-center gap-2.5">
                  <LayoutDashboard className="h-4 w-4 opacity-75" />
                  Control Tower
                </span>
              </>
            )}
          </NavLink>
          <NavLink to="/resolved-tickets" className={navClass}>
            {({ isActive }) => (
              <>
                {isActive && (
                  <span className="absolute top-1.5 bottom-1.5 left-0 w-[2px] rounded-r-full bg-[#F3F4F6]" />
                )}
                <span className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 opacity-75" />
                  Resolved Tickets
                </span>
                {ticketCount !== null && (
                  <span className="font-mono-code rounded-[6px] border border-[#232730] bg-[#15181E] px-1.5 py-0.5 text-[10px] text-[#9CA3AF]">
                    {ticketCount}
                  </span>
                )}
              </>
            )}
          </NavLink>
          <NavLink to="/audit" className={navClass}>
            {({ isActive }) => (
              <>
                {isActive && (
                  <span className="absolute top-1.5 bottom-1.5 left-0 w-[2px] rounded-r-full bg-[#F3F4F6]" />
                )}
                <span className="flex items-center gap-2.5">
                  <ScrollText className="h-4 w-4 opacity-75" />
                  Audit Trail
                </span>
              </>
            )}
          </NavLink>
          <NavLink to="/brands" className={navClass}>
            {({ isActive }) => (
              <>
                {isActive && (
                  <span className="absolute top-1.5 bottom-1.5 left-0 w-[2px] rounded-r-full bg-[#F3F4F6]" />
                )}
                <span className="flex items-center gap-2.5">
                  <SlidersHorizontal className="h-4 w-4 opacity-75" />
                  Brand Rules
                </span>
              </>
            )}
          </NavLink>

          <div className="space-y-1 pt-4">
            <p className="mb-1.5 px-2.5 text-[10px] font-semibold tracking-[0.08em] text-[#7D8596] uppercase">
              Explore & Setup
            </p>
            <NavLink to="/benchmarks" className={navClass}>
              <span className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 text-[#6EE7B7]" />
                Safety & M6 Lab
              </span>
            </NavLink>
            <NavLink to="/setup" className={navClass}>
              <span className="flex items-center gap-2.5">
                <Wrench className="h-4 w-4 opacity-75" />
                Setup & GitHub
              </span>
            </NavLink>
            <NavLink
              to="/chat"
              className="mt-1.5 flex items-center justify-between rounded-[8px] border border-[#232730] bg-[#15181E] px-2.5 py-2 text-[12px] font-medium text-[#E5E7EB] transition hover:border-[#3A404D] hover:bg-[#1C2028]"
            >
              <span className="flex items-center gap-2">
                <MessageSquare className="h-3.5 w-3.5 text-[#6EE7B7]" />
                Customer Chat
              </span>
              <ExternalLink className="h-3 w-3 text-[#7D8596]" />
            </NavLink>
          </div>
        </nav>

        <div className="space-y-2 border-t border-[#232730] p-3">
          {user ? (
            <div className="flex items-center justify-between gap-2 rounded-[10px] border border-[#232730] bg-[#15181E] px-3 py-2 text-[11px]">
              <span className="flex min-w-0 items-center gap-1.5 text-[#E5E7EB]">
                <User className="h-3.5 w-3.5 shrink-0 text-[#6EE7B7]" />
                <span className="truncate">{user.full_name}</span>
              </span>
              <button
                type="button"
                aria-label="Sign out"
                onClick={() => void logout()}
                className="cursor-pointer text-[#7D8596] hover:text-[#F3F4F6]"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="flex items-center justify-center gap-1.5 rounded-[10px] border border-[#232730] bg-[#15181E] px-3 py-2 text-[12px] font-medium text-[#E5E7EB] transition hover:border-[#3A404D]"
            >
              <KeyRound className="h-3.5 w-3.5 text-[#6EE7B7]" />
              Sign In
            </Link>
          )}
          <div className="rounded-[10px] border border-[#232730] bg-[#15181E] p-3">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-[#9CA3AF]">System</span>
              <span className="flex items-center gap-1.5 font-medium text-[#F3F4F6]">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    health?.status === 'ok' ? 'bg-[#34D399]' : 'bg-[#FCA5A5]'
                  }`}
                />
                {health?.status === 'ok' ? 'Healthy' : 'Offline'}
              </span>
            </div>
            {quota && (
              <div className="mt-2.5 border-t border-[#232730] pt-2.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#7D8596]">Daily Limit</span>
                  <span className="font-mono-code text-[#F3F4F6]">
                    {quota.daily_remaining ?? '∞'}/{quota.daily_limit || '∞'}
                  </span>
                </div>
                <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-[#232730]">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      exhausted
                        ? 'bg-[#FCA5A5]'
                        : lowQuota
                          ? 'bg-[#FCD34D]'
                          : 'bg-[#6EE7B7]'
                    }`}
                    style={{
                      width: `${
                        quota.daily_limit > 0
                          ? Math.min(
                              100,
                              Math.max(2, ((quota.daily_remaining ?? 0) / quota.daily_limit) * 100),
                            )
                          : 100
                      }%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-[#232730] bg-[#0A0B0E]/88 px-5 py-3 backdrop-blur-md">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex items-center gap-1 rounded-[8px] border border-[#232730] bg-[#101216] p-0.5 lg:hidden">
              <NavLink
                to="/ops"
                className={({ isActive }) =>
                  `rounded-[6px] px-2 py-1 text-[11px] font-medium ${
                    isActive ? 'bg-[#F3F4F6] text-[#0A0B0E]' : 'text-[#9CA3AF]'
                  }`
                }
              >
                Ops
              </NavLink>
              <NavLink
                to="/resolved-tickets"
                className={({ isActive }) =>
                  `rounded-[6px] px-2 py-1 text-[11px] font-medium ${
                    isActive ? 'bg-[#F3F4F6] text-[#0A0B0E]' : 'text-[#9CA3AF]'
                  }`
                }
              >
                Resolved
              </NavLink>
              <NavLink
                to="/audit"
                className={({ isActive }) =>
                  `rounded-[6px] px-2 py-1 text-[11px] font-medium ${
                    isActive ? 'bg-[#F3F4F6] text-[#0A0B0E]' : 'text-[#9CA3AF]'
                  }`
                }
              >
                Audit
              </NavLink>
              <NavLink
                to="/brands"
                className={({ isActive }) =>
                  `rounded-[6px] px-2 py-1 text-[11px] font-medium ${
                    isActive ? 'bg-[#F3F4F6] text-[#0A0B0E]' : 'text-[#9CA3AF]'
                  }`
                }
              >
                Brands
              </NavLink>
            </div>
            <div className="min-w-0">
              <h1 className="font-display truncate text-[14px] font-semibold text-[#F3F4F6]">
                {meta.title}
              </h1>
              <p className="hidden truncate text-[12px] text-[#7D8596] sm:block">{meta.subtitle}</p>
            </div>
          </div>

          <div className="relative flex shrink-0 items-center gap-2.5">
            <LanguageSwitcher compact />
            {quota && (
              <button
                type="button"
                onClick={() => setQuotaOpen((open) => !open)}
                className={`font-mono-code inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-medium transition hover:border-[#3A404D] ${
                  exhausted
                    ? 'border-[#4D2228] bg-[#241114] text-[#FCA5A5]'
                    : lowQuota
                      ? 'border-[#4A3B1E] bg-[#241D0F] text-[#FCD34D]'
                      : 'border-[#232730] bg-[#15181E] text-[#E5E7EB]'
                }`}
              >
                <Gauge className="h-3.5 w-3.5 opacity-75" />
                <span>
                  {quota.daily_limit > 0
                    ? `${quota.daily_remaining ?? 0}/${quota.daily_limit} left`
                    : `${quota.daily_used} used`}
                </span>
                {quota.minute_limit > 0 && (
                  <span className="hidden border-l border-[#2A2F3A] pl-2 text-[#9CA3AF] sm:inline">
                    {quota.minute_used}/{quota.minute_limit} rpm
                  </span>
                )}
              </button>
            )}

            <span
              className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] font-medium sm:inline-flex ${
                health?.status === 'ok'
                  ? 'border-[#1E4433] bg-[#0F241A] text-[#6EE7B7]'
                  : 'border-[#4D2228] bg-[#241114] text-[#FCA5A5]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  health?.status === 'ok' ? 'bg-[#34D399]' : 'bg-[#FCA5A5]'
                }`}
              />
              {health?.status === 'ok' ? 'Online' : 'Offline'}
            </span>

            {quotaOpen && quota && (
              <div className="fade-in absolute top-11 right-0 z-40 w-72 rounded-[14px] border border-[#3A404D] bg-[#15181E] p-4 shadow-[0_24px_60px_-20px_rgba(0,0,0,0.9)]">
                <div className="flex items-center justify-between">
                  <p className="font-display text-[12px] font-semibold text-[#F3F4F6]">
                    Daily Agent Quota
                  </p>
                  <button
                    type="button"
                    onClick={() => setQuotaOpen(false)}
                    className="cursor-pointer text-[11px] text-[#7D8596] hover:text-[#F3F4F6]"
                  >
                    Close
                  </button>
                </div>
                <div className="mt-3 space-y-1.5 text-[12px]">
                  <div className="flex justify-between">
                    <span className="text-[#9CA3AF]">Used today</span>
                    <span className="font-mono-code text-[#F3F4F6]">
                      {quota.daily_used} / {quota.daily_limit || '∞'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#9CA3AF]">This minute</span>
                    <span className="font-mono-code text-[#F3F4F6]">
                      {quota.minute_used} / {quota.minute_limit || '∞'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#9CA3AF]">Quota date</span>
                    <span className="font-mono-code text-[#E5E7EB]">{quota.quota_date}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-[#9CA3AF]">Stored in</span>
                    <span className="text-[#E5E7EB] capitalize">{quota.storage}</span>
                  </div>
                </div>
                <form
                  onSubmit={(e) => void handleCalibrate(e)}
                  className="mt-3 border-t border-[#232730] pt-3"
                >
                  <label className="mb-1 block text-[11px] text-[#9CA3AF]">
                    Sync counter manually (used today)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={0}
                      value={calValue}
                      onChange={(e) => setCalValue(e.target.value)}
                      placeholder={String(quota.daily_used)}
                      className="min-w-0 flex-1 rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-2.5 py-1.5 text-[12px] text-[#F3F4F6] placeholder-[#7D8596] focus:border-[#3A404D] focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={calBusy}
                      className="cursor-pointer rounded-[8px] bg-[#F3F4F6] px-3 py-1.5 text-[12px] font-medium text-[#0A0B0E] transition hover:bg-white disabled:opacity-50"
                    >
                      Save
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-5 lg:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
