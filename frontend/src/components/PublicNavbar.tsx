import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { ExternalLink, LogOut, Menu, User, X } from 'lucide-react'
import { fetchHealth } from '../api'
import { useAuth } from '../context/useAuth'
import LanguageSwitcher from './LanguageSwitcher'

const GITHUB_URL = 'https://github.com/Fusion831/IndiaAIOpen-Daksh'

export default function PublicNavbar() {
  const { user, logout } = useAuth()
  const [healthy, setHealthy] = useState<boolean | null>(null)
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    void fetchHealth()
      .then((res) => setHealthy(res.status === 'ok'))
      .catch(() => setHealthy(false))
  }, [])

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-[8px] px-2.5 py-1.5 text-[12px] font-medium transition ${
      isActive
        ? 'bg-[#1C2028] text-[#F3F4F6]'
        : 'text-[#9CA3AF] hover:bg-[#15181E] hover:text-[#F3F4F6]'
    }`

  return (
    <header className="sticky top-0 z-40 border-b border-[#232730] bg-[#0A0B0E]/88 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-3 px-5 py-3">
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <span className="font-display flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#F3F4F6] text-[13px] font-bold text-[#0A0B0E]">
            D
          </span>
          <div className="min-w-0">
            <p className="font-display text-[13px] font-semibold tracking-tight text-[#F3F4F6]">
              Dellivery
            </p>
            <p className="hidden text-[10px] text-[#7D8596] sm:block">NDR Rescue Platform</p>
          </div>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex">
          <NavLink to="/" end className={navClass}>
            Overview
          </NavLink>
          <NavLink to="/benchmarks" className={navClass}>
            Safety & M6
          </NavLink>
          <NavLink to="/setup" className={navClass}>
            Setup & Deploy
          </NavLink>
          <Link
            to="/ops"
            className="rounded-[8px] px-2.5 py-1.5 text-[12px] font-medium text-[#9CA3AF] transition hover:bg-[#15181E] hover:text-[#F3F4F6]"
          >
            Ops Console
          </Link>
          <Link
            to="/chat"
            className="rounded-[8px] px-2.5 py-1.5 text-[12px] font-medium text-[#9CA3AF] transition hover:bg-[#15181E] hover:text-[#F3F4F6]"
          >
            Customer Chat
          </Link>
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-[8px] px-2.5 py-1.5 text-[12px] font-medium text-[#9CA3AF] transition hover:bg-[#15181E] hover:text-[#F3F4F6]"
          >
            GitHub
            <ExternalLink className="h-3 w-3 opacity-70" />
          </a>
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden sm:block">
            <LanguageSwitcher compact />
          </div>

          <span
            className={`hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium md:inline-flex ${
              healthy === true
                ? 'border-[#1E4433] bg-[#0F241A] text-[#6EE7B7]'
                : healthy === false
                  ? 'border-[#4D2228] bg-[#241114] text-[#FCA5A5]'
                  : 'border-[#232730] bg-[#15181E] text-[#9CA3AF]'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                healthy === true
                  ? 'bg-[#34D399]'
                  : healthy === false
                    ? 'bg-[#FCA5A5]'
                    : 'bg-[#7D8596]'
              }`}
            />
            {healthy === true ? 'Live' : healthy === false ? 'Offline' : 'Checking'}
          </span>

          {user ? (
            <div className="flex items-center gap-1.5">
              <span className="hidden items-center gap-1.5 rounded-[8px] border border-[#232730] bg-[#15181E] px-2.5 py-1.5 text-[12px] text-[#E5E7EB] sm:inline-flex">
                <User className="h-3.5 w-3.5 text-[#6EE7B7]" />
                <span className="max-w-[120px] truncate">{user.full_name}</span>
              </span>
              <button
                type="button"
                aria-label="Sign out"
                onClick={() => void logout()}
                className="inline-flex cursor-pointer items-center gap-1 rounded-[8px] border border-[#232730] bg-[#15181E] px-2.5 py-1.5 text-[12px] font-medium text-[#9CA3AF] transition hover:border-[#3A404D] hover:text-[#F3F4F6]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="rounded-[8px] bg-[#F3F4F6] px-3.5 py-1.5 text-[12px] font-medium text-[#0A0B0E] transition hover:bg-white"
            >
              Sign In
            </Link>
          )}

          <button
            type="button"
            aria-label="Toggle menu"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex cursor-pointer items-center justify-center rounded-[8px] border border-[#232730] bg-[#15181E] p-1.5 text-[#E5E7EB] lg:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="fade-in space-y-1 border-t border-[#232730] bg-[#101216] px-5 py-3 lg:hidden">
          <div className="flex flex-col gap-1">
            <NavLink to="/" end className={navClass} onClick={() => setMobileOpen(false)}>
              Overview
            </NavLink>
            <NavLink to="/benchmarks" className={navClass} onClick={() => setMobileOpen(false)}>
              Safety & M6
            </NavLink>
            <NavLink to="/setup" className={navClass} onClick={() => setMobileOpen(false)}>
              Setup & Deploy
            </NavLink>
            <Link
              to="/ops"
              onClick={() => setMobileOpen(false)}
              className="rounded-[8px] px-2.5 py-1.5 text-[12px] font-medium text-[#9CA3AF]"
            >
              Ops Console
            </Link>
            <Link
              to="/chat"
              onClick={() => setMobileOpen(false)}
              className="rounded-[8px] px-2.5 py-1.5 text-[12px] font-medium text-[#9CA3AF]"
            >
              Customer Chat
            </Link>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 rounded-[8px] px-2.5 py-1.5 text-[12px] font-medium text-[#9CA3AF]"
            >
              GitHub
              <ExternalLink className="h-3 w-3 opacity-70" />
            </a>
          </div>
          <div className="pt-2 sm:hidden">
            <LanguageSwitcher compact />
          </div>
        </div>
      )}
    </header>
  )
}
