import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Check, Copy } from 'lucide-react'
import PublicNavbar from '../components/PublicNavbar'
import { useAuth } from '../context/useAuth'
import type { UserRole } from '../types'

const DEMO_EMAIL = 'judge@dellivery.in'
const DEMO_PASSWORD = 'Dellivery2026!'

export default function LoginPage() {
  const navigate = useNavigate()
  const { user, login, register } = useAuth()
  const [tab, setTab] = useState<'login' | 'register'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [role, setRole] = useState<UserRole>('judge')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState<string | null>(null)

  const copyText = (key: string, value: string) => {
    void navigator.clipboard?.writeText(value)
    setCopied(key)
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
          full_name: fullName.trim() || 'Operator',
          role,
        })
      }
      navigate('/workspace')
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

  const handleDemoSignIn = async () => {
    setBusy(true)
    setError(null)
    setTab('login')
    setEmail(DEMO_EMAIL)
    setPassword(DEMO_PASSWORD)
    try {
      await login({ email: DEMO_EMAIL, password: DEMO_PASSWORD })
      navigate('/workspace')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo sign-in failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#111113]">
      <PublicNavbar />

      <main className="mx-auto flex min-h-[calc(100vh-56px)] max-w-[1280px] items-center justify-center px-5 py-10">
        <div className="page-enter w-full max-w-[420px]">
          <div className="mb-6 text-center">
            <h1 className="font-display text-[24px] font-bold tracking-[-0.025em] text-[#111113]">
              Sign in to Dellivery NDR Ops
            </h1>
            <p className="mt-1.5 text-[13px] text-[#52525B]">
              Access your operations workspace, live customer chat simulator, and resolved ticket
              archive.
            </p>
          </div>

          <div className="overflow-hidden rounded-lg border border-[#E5E5E0] bg-white">
            <div className="p-6">
              {user && (
                <div className="mb-4 flex items-center justify-between gap-2 rounded-md border border-[#ABEFC6] bg-[#ECFDF3] px-3 py-2 text-[12px] text-[#067647]">
                  <span className="truncate">
                    Signed in as <strong>{user.full_name}</strong>
                  </span>
                  <Link to="/workspace" className="shrink-0 font-semibold underline">
                    Continue
                  </Link>
                </div>
              )}

              <div className="mb-5 grid grid-cols-2 gap-1 rounded-md border border-[#E5E5E0] bg-[#F2F2EE] p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setTab('login')
                    setError(null)
                  }}
                  className={`cursor-pointer rounded-[4px] py-1.5 text-[12px] font-medium transition ${
                    tab === 'login'
                      ? 'bg-white text-[#111113] shadow-2xs ring-1 ring-[#E5E5E0]'
                      : 'text-[#52525B] hover:text-[#111113]'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setTab('register')
                    setError(null)
                  }}
                  className={`cursor-pointer rounded-[4px] py-1.5 text-[12px] font-medium transition ${
                    tab === 'register'
                      ? 'bg-white text-[#111113] shadow-2xs ring-1 ring-[#E5E5E0]'
                      : 'text-[#52525B] hover:text-[#111113]'
                  }`}
                >
                  Create Account
                </button>
              </div>

              {error && (
                <div className="mb-4 rounded-md border border-[#FECDCA] bg-[#FEF3F2] px-3 py-2 text-[12px] text-[#B42318]">
                  {error}
                </div>
              )}

              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
                {tab === 'register' && (
                  <>
                    <div>
                      <label
                        htmlFor="auth-full-name"
                        className="mb-1 block text-[12px] font-medium text-[#111113]"
                      >
                        Full name
                      </label>
                      <input
                        id="auth-full-name"
                        name="full_name"
                        type="text"
                        autoComplete="name"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Priya Menon"
                        className="h-9 w-full rounded-md border border-[#E5E5E0] bg-white px-3 text-[13px] text-[#111113] placeholder-[#A1A1AA] focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#DBEAFE] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="auth-role"
                        className="mb-1 block text-[12px] font-medium text-[#111113]"
                      >
                        Role
                      </label>
                      <select
                        id="auth-role"
                        name="role"
                        value={role}
                        onChange={(e) => setRole(e.target.value as UserRole)}
                        className="h-9 w-full rounded-md border border-[#E5E5E0] bg-white px-3 text-[13px] text-[#111113] focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#DBEAFE] focus:outline-none"
                      >
                        <option value="judge">Reviewer / Evaluator</option>
                        <option value="ops_lead">Operations Lead</option>
                        <option value="customer">Brand Manager</option>
                      </select>
                    </div>
                  </>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="mb-1 block text-[12px] font-medium text-[#111113]"
                  >
                    Email address
                  </label>
                  <input
                    id="auth-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@company.com"
                    className="h-9 w-full rounded-md border border-[#E5E5E0] bg-white px-3 text-[13px] text-[#111113] placeholder-[#A1A1AA] focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#DBEAFE] focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="mb-1 block text-[12px] font-medium text-[#111113]"
                  >
                    Password
                  </label>
                  <input
                    id="auth-password"
                    name="password"
                    type="password"
                    autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                    required
                    minLength={tab === 'register' ? 6 : 1}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={tab === 'register' ? 'Minimum 6 characters' : 'Enter password'}
                    className="h-9 w-full rounded-md border border-[#E5E5E0] bg-white px-3 text-[13px] text-[#111113] placeholder-[#A1A1AA] focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#DBEAFE] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-md bg-[#1D4ED8] px-4 text-[13px] font-semibold text-white transition hover:bg-[#1E40AF] disabled:opacity-50"
                >
                  {busy
                    ? 'Signing in...'
                    : tab === 'login'
                      ? 'Sign in to Control Desk'
                      : 'Create Account'}
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>
            </div>

            <div className="border-t border-[#E5E5E0] bg-[#F7F7F5] px-6 py-4">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-[#52525B]">Demo operator account</span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleDemoSignIn()}
                  className="cursor-pointer font-semibold text-[#1D4ED8] hover:underline disabled:opacity-50"
                >
                  One-click sign in
                </button>
              </div>
              <div className="mt-2 grid gap-1.5 text-[11px]">
                <div className="flex items-center justify-between rounded-md border border-[#E5E5E0] bg-white px-2.5 py-1.5">
                  <span className="text-[#71717A]">Email</span>
                  <button
                    type="button"
                    onClick={() => copyText('email', DEMO_EMAIL)}
                    className="font-mono-code inline-flex cursor-pointer items-center gap-1.5 text-[#111113] hover:text-[#1D4ED8]"
                  >
                    {DEMO_EMAIL}
                    {copied === 'email' ? (
                      <Check className="h-3 w-3 text-[#067647]" />
                    ) : (
                      <Copy className="h-3 w-3 text-[#71717A]" />
                    )}
                  </button>
                </div>
                <div className="flex items-center justify-between rounded-md border border-[#E5E5E0] bg-white px-2.5 py-1.5">
                  <span className="text-[#71717A]">Password</span>
                  <button
                    type="button"
                    onClick={() => copyText('password', DEMO_PASSWORD)}
                    className="font-mono-code inline-flex cursor-pointer items-center gap-1.5 text-[#111113] hover:text-[#1D4ED8]"
                  >
                    {DEMO_PASSWORD}
                    {copied === 'password' ? (
                      <Check className="h-3 w-3 text-[#067647]" />
                    ) : (
                      <Copy className="h-3 w-3 text-[#71717A]" />
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <p className="mt-5 text-center text-[12px] text-[#71717A]">
            <Link
              to="/workspace"
              className="font-medium text-[#52525B] underline decoration-[#D4D4CE] underline-offset-4 hover:text-[#111113]"
            >
              Continue as guest to choose a workspace →
            </Link>
          </p>
        </div>
      </main>
    </div>
  )
}
