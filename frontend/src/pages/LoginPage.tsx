import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Copy, KeyRound, ShieldCheck, UserPlus } from 'lucide-react'
import FocusCard from '../components/FocusCard'
import PublicNavbar from '../components/PublicNavbar'
import { useAuth } from '../context/useAuth'
import type { UserRole } from '../types'

const DEMO_EMAIL = 'judge@dellivery.in'
const DEMO_PASSWORD = 'Dellivery2026!'

export default function LoginPage() {
  const navigate = useNavigate()
  const { user, login, register } = useAuth()
  const [tab, setTab] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState(DEMO_EMAIL)
  const [password, setPassword] = useState(DEMO_PASSWORD)
  const [fullName, setFullName] = useState('')
  const [role, setRole] = useState<UserRole>('judge')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)

  const copyText = (label: string, value: string) => {
    void navigator.clipboard?.writeText(value)
    setCopied(label)
    window.setTimeout(() => setCopied(null), 1500)
  }

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      if (tab === 'login') {
        await login({ email: email.trim(), password })
      } else {
        await register({
          email: email.trim(),
          password,
          full_name: fullName.trim() || 'Reviewer',
          role,
        })
      }
      navigate('/ops')
    } catch (err) {
      let msg = err instanceof Error ? err.message : 'Authentication failed'
      try {
        const parsed = JSON.parse(msg) as { detail?: string }
        if (parsed.detail) msg = parsed.detail
      } catch {
        msg = err instanceof Error ? err.message : 'Authentication failed'
      }
      setError(msg)
    } finally {
      setBusy(false)
    }
  }

  const handleDemoLogin = async () => {
    setBusy(true)
    setError(null)
    setTab('login')
    setEmail(DEMO_EMAIL)
    setPassword(DEMO_PASSWORD)
    try {
      await login({ email: DEMO_EMAIL, password: DEMO_PASSWORD })
      navigate('/ops')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo sign-in failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#0A0B0E] text-[#F3F4F6]">
      <PublicNavbar />

      <main className="landing-grid mx-auto flex min-h-[calc(100vh-61px)] max-w-[1120px] items-center px-5 py-10">
        <div className="grid w-full gap-6 lg:grid-cols-12">
          <div className="hero-rise flex flex-col justify-center space-y-5 lg:col-span-6">
            <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-[#1E4433] bg-[#0F241A] px-3 py-1 text-[11px] font-medium text-[#6EE7B7]">
              <ShieldCheck className="h-3.5 w-3.5" />
              Backed by Neon PostgreSQL Sessions
            </span>
            <h1 className="font-display text-[32px] leading-[1.15] font-bold tracking-[-0.03em] text-[#F3F4F6] sm:text-[38px]">
              Step into the recovery desk.
            </h1>
            <p className="max-w-md text-[14px] leading-relaxed text-[#9CA3AF]">
              Sign in with the premade Judge account or register your own profile stored directly in
              Neon (`users` & `user_sessions` tables, salted `scrypt` password hashes).
            </p>

            <FocusCard className="space-y-3 p-5">
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-[13px] font-semibold text-[#F3F4F6]">
                  Premade Judge Account
                </p>
                <span className="rounded-full border border-[#1E4433] bg-[#0F241A] px-2 py-0.5 text-[10px] font-medium text-[#6EE7B7]">
                  Auto-seeded
                </span>
              </div>
              <div className="space-y-2 text-[12px]">
                <div className="flex items-center justify-between rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2">
                  <span className="text-[#9CA3AF]">Email</span>
                  <button
                    type="button"
                    onClick={() => copyText('email', DEMO_EMAIL)}
                    className="font-mono-code inline-flex cursor-pointer items-center gap-1.5 text-[#F3F4F6] hover:text-[#6EE7B7]"
                  >
                    {DEMO_EMAIL}
                    {copied === 'email' ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#6EE7B7]" />
                    ) : (
                      <Copy className="h-3 w-3 opacity-60" />
                    )}
                  </button>
                </div>
                <div className="flex items-center justify-between rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2">
                  <span className="text-[#9CA3AF]">Password</span>
                  <button
                    type="button"
                    onClick={() => copyText('password', DEMO_PASSWORD)}
                    className="font-mono-code inline-flex cursor-pointer items-center gap-1.5 text-[#F3F4F6] hover:text-[#6EE7B7]"
                  >
                    {DEMO_PASSWORD}
                    {copied === 'password' ? (
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#6EE7B7]" />
                    ) : (
                      <Copy className="h-3 w-3 opacity-60" />
                    )}
                  </button>
                </div>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDemoLogin()}
                className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[8px] bg-[#6EE7B7] px-4 py-2 text-[13px] font-semibold text-[#0A0B0E] transition hover:bg-[#9AF0CD] disabled:opacity-50"
              >
                <KeyRound className="h-4 w-4" />
                Use Demo Credentials & Sign In
              </button>
            </FocusCard>

            <Link
              to="/ops"
              className="inline-flex w-fit items-center gap-1.5 text-[12px] font-medium text-[#9CA3AF] underline decoration-[#3A404D] underline-offset-4 transition hover:text-[#F3F4F6]"
            >
              Continue as Guest without signing in
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="hero-rise lg:col-span-6" style={{ animationDelay: '90ms' }}>
            <FocusCard className="p-6 sm:p-7">
              {user && (
                <div className="mb-4 flex items-center justify-between rounded-[10px] border border-[#1E4433] bg-[#0F241A] px-3.5 py-2.5 text-[12px] text-[#6EE7B7]">
                  <span>
                    Currently signed in as <strong>{user.full_name}</strong> ({user.email})
                  </span>
                  <Link to="/ops" className="font-semibold underline underline-offset-2">
                    Go to Ops
                  </Link>
                </div>
              )}

              <div className="mb-5 grid grid-cols-2 gap-1 rounded-[10px] border border-[#232730] bg-[#0A0B0E] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setTab('login')
                    setError(null)
                  }}
                  className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[8px] py-2 text-[12px] font-medium transition ${
                    tab === 'login'
                      ? 'bg-[#1C2028] text-[#F3F4F6]'
                      : 'text-[#7D8596] hover:text-[#F3F4F6]'
                  }`}
                >
                  <KeyRound className="h-3.5 w-3.5" />
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('register')
                    setEmail('')
                    setPassword('')
                    setError(null)
                  }}
                  className={`inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[8px] py-2 text-[12px] font-medium transition ${
                    tab === 'register'
                      ? 'bg-[#1C2028] text-[#F3F4F6]'
                      : 'text-[#7D8596] hover:text-[#F3F4F6]'
                  }`}
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  Create Account
                </button>
              </div>

              {error && (
                <div className="mb-4 rounded-[8px] border border-[#4D2228] bg-[#241114] px-3.5 py-2.5 text-[12px] text-[#FCA5A5]">
                  {error}
                </div>
              )}

              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
                {tab === 'register' && (
                  <>
                    <div>
                      <label className="mb-1.5 block text-[11px] font-semibold tracking-[0.05em] text-[#9CA3AF] uppercase">
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Priya Menon"
                        className="w-full rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2.5 text-[13px] text-[#F3F4F6] placeholder-[#7D8596] focus:border-[#3A404D] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="mb-1.5 block text-[11px] font-semibold tracking-[0.05em] text-[#9CA3AF] uppercase">
                        Workspace Role
                      </label>
                      <select
                        value={role}
                        onChange={(e) => setRole(e.target.value as UserRole)}
                        className="w-full rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2.5 text-[13px] text-[#F3F4F6] focus:border-[#3A404D] focus:outline-none"
                      >
                        <option value="judge">Judge / Reviewer</option>
                        <option value="ops_lead">Ops Desk Lead</option>
                        <option value="customer">Customer Tester</option>
                      </select>
                    </div>
                  </>
                )}

                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold tracking-[0.05em] text-[#9CA3AF] uppercase">
                    Email Address
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="w-full rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2.5 text-[13px] text-[#F3F4F6] placeholder-[#7D8596] focus:border-[#3A404D] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-[11px] font-semibold tracking-[0.05em] text-[#9CA3AF] uppercase">
                    Password
                  </label>
                  <input
                    type="password"
                    required
                    minLength={tab === 'register' ? 6 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={tab === 'register' ? 'Minimum 6 characters' : 'Enter password'}
                    className="w-full rounded-[8px] border border-[#232730] bg-[#0A0B0E] px-3 py-2.5 text-[13px] text-[#F3F4F6] placeholder-[#7D8596] focus:border-[#3A404D] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-[8px] bg-[#F3F4F6] px-4 py-2.5 text-[13px] font-semibold text-[#0A0B0E] transition hover:bg-white disabled:opacity-50"
                >
                  {busy
                    ? 'Please wait...'
                    : tab === 'login'
                      ? 'Sign In to Workspace'
                      : 'Create Neon Account'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            </FocusCard>
          </div>
        </div>
      </main>
    </div>
  )
}
