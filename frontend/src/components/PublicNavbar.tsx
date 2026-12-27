import { useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { GitBranch, LogOut, Menu, User, X } from 'lucide-react'
import { useAuth } from '../context/useAuth'

const GITHUB_URL = 'https://github.com/Fusion831/IndiaAIOpen-Daksh'

export default function PublicNavbar() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const onLoginPage = location.pathname === '/login'

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `rounded-md px-3 py-1.5 text-[13px] font-medium transition-colors ${
      isActive ? 'bg-[#F2F2EE] text-[#111113]' : 'text-[#52525B] hover:bg-[#F7F7F5] hover:text-[#111113]'
    }`

  return (
    <header className="sticky top-0 z-40 h-14 border-b border-[#E5E5E0] bg-white">
      <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-4 px-5">
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <span className="font-display flex h-7 w-7 items-center justify-center rounded-md bg-[#1D4ED8] text-[13px] font-bold text-white">
            D
          </span>
          <span className="font-display text-[15px] font-bold tracking-tight text-[#111113]">
            Dellivery
          </span>
          <span className="font-mono-code rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-1.5 py-0.5 text-[10px] font-medium text-[#52525B]">
            NDR Ops
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          <NavLink to="/" end className={navClass}>
            Overview
          </NavLink>
          <NavLink to="/ops" className={navClass}>
            Ops Console
          </NavLink>
          <NavLink to="/chat" className={navClass}>
            Customer Chat
          </NavLink>
          <NavLink to="/guardrails" className={navClass}>
            Guardrails
          </NavLink>
          <NavLink to="/setup" className={navClass}>
            Setup
          </NavLink>
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <a
            href={GITHUB_URL}
            target="_blank"
            rel="noreferrer"
            aria-label="GitHub Repository"
            className="hidden h-8 w-8 items-center justify-center rounded-md border border-transparent text-[#52525B] transition hover:border-[#E5E5E0] hover:bg-[#F7F7F5] hover:text-[#111113] sm:inline-flex"
          >
            <GitBranch className="h-4 w-4" />
          </a>

          {user ? (
            <div className="flex items-center gap-1.5">
              <Link
                to="/workspace"
                className="hidden items-center gap-1.5 rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-2.5 py-1.5 text-[12px] font-medium text-[#111113] transition hover:border-[#D4D4CE] sm:inline-flex"
              >
                <User className="h-3.5 w-3.5 text-[#1D4ED8]" />
                <span className="max-w-[120px] truncate">{user.full_name}</span>
              </Link>
              <button
                type="button"
                aria-label="Sign out"
                onClick={() => void logout()}
                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-[#E5E5E0] bg-white px-2.5 text-[12px] font-medium text-[#52525B] transition hover:bg-[#F7F7F5] hover:text-[#111113]"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          ) : (
            !onLoginPage && (
              <Link
                to="/login"
                className="inline-flex h-8 items-center rounded-md bg-[#111113] px-3.5 text-[13px] font-medium text-white transition hover:bg-[#27272A]"
              >
                Sign In
              </Link>
            )
          )}

          <button
            type="button"
            aria-label="Toggle menu"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-[#E5E5E0] bg-white text-[#111113] md:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="fade-in space-y-1 border-b border-[#E5E5E0] bg-white px-5 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            <NavLink to="/" end className={navClass} onClick={() => setMobileOpen(false)}>
              Overview
            </NavLink>
            <NavLink to="/ops" className={navClass} onClick={() => setMobileOpen(false)}>
              Ops Console
            </NavLink>
            <NavLink to="/chat" className={navClass} onClick={() => setMobileOpen(false)}>
              Customer Chat
            </NavLink>
            <NavLink to="/guardrails" className={navClass} onClick={() => setMobileOpen(false)}>
              Guardrails
            </NavLink>
            <NavLink to="/setup" className={navClass} onClick={() => setMobileOpen(false)}>
              Setup
            </NavLink>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-medium text-[#52525B]"
            >
              <GitBranch className="h-4 w-4" />
              GitHub
            </a>
          </div>
        </div>
      )}
    </header>
  )
}
