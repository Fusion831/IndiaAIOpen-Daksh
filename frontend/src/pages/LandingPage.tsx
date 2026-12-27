import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, ExternalLink } from 'lucide-react'
import { fetchResolvedTickets } from '../api'
import PublicNavbar from '../components/PublicNavbar'
import type { ResolvedTicketSummary } from '../types'

const GITHUB_URL = 'https://github.com/Fusion831/IndiaAIOpen-Daksh'

interface PreviewScenario {
  id: string
  label: string
  awb: string
  brand: string
  cod: string
  language: string
  customerMsg: string
  agentMsg: string
  method: string
  endpoint: string
  payload: Record<string, string>
  badge: string
}

const PREVIEW_SCENARIOS: PreviewScenario[] = [
  {
    id: 'hinglish',
    label: 'Hinglish Slot',
    awb: 'DLVS8492014B',
    brand: 'Wakefit',
    cod: '₹799 COD',
    language: 'Hinglish',
    customerMsg: 'Kal afternoon bhej dena, aaj office mein tha.',
    agentMsg: 'Done — your Wakefit order is rescheduled for 2026-12-28 (afternoon slot).',
    method: 'POST',
    endpoint: '/v1/shipments/DLVS8492014B/reattempt',
    payload: {
      date: '2026-12-28',
      slot: 'afternoon',
      idempotency: 'sha256:9f3a...d21c',
    },
    badge: 'Delivery Rescheduled',
  },
  {
    id: 'tamil',
    label: 'Tamil Prepaid',
    awb: 'DLVS5109823C',
    brand: 'boAt',
    cod: '₹1,299 COD',
    language: 'தமிழ்',
    customerMsg: 'கையில் பணம் இல்லை, ஆன்லைனில் செலுத்தலாமா?',
    agentMsg: 'நிச்சயமாக! உங்கள் ஆன்லைன் கட்டண இணைப்பு அனுப்பப்பட்டுள்ளது.',
    method: 'POST',
    endpoint: '/v1/shipments/DLVS5109823C/payment-mode',
    payload: {
      mode: 'prepaid',
      link_sent: 'true',
      idempotency: 'sha256:4b8e...109a',
    },
    badge: 'Switched to Prepaid',
  },
  {
    id: 'address',
    label: 'Address Check',
    awb: 'DLVS2041975A',
    brand: 'Bewakoof',
    cod: '₹649 COD',
    language: 'English',
    customerMsg: 'Flat 42B, Indiranagar 100ft Rd, near SBI ATM, Bengaluru 560038.',
    agentMsg: 'Pincode 560038 is serviceable. Your updated delivery address is saved.',
    method: 'POST',
    endpoint: '/v1/shipments/DLVS2041975A/address',
    payload: {
      pincode: '560038 (serviceable)',
      landmark: 'SBI ATM',
      idempotency: 'sha256:7c21...8e4f',
    },
    badge: 'Address Verified',
  },
]

const SPEC_ROWS = [
  {
    index: '01',
    title: 'Capture failed attempt',
    description:
      'Ingests non-delivery reports via webhook or paginated polling with per-key rate limiting, exponential backoff, and retry handling across flaky upstream errors.',
    detail: '30 req/min/key · safe retry',
  },
  {
    index: '02',
    title: 'Resolve in the customer’s language',
    description:
      'Opens a tailored WhatsApp-style chat in English, Hinglish, Hindi, or Tamil. Checks IST dates (skipping Sundays), validates 6-digit pincodes, masks personal data, and honors STOP instantly.',
    detail: 'EN · Hinglish · हिन्दी · தமிழ்',
  },
  {
    index: '03',
    title: 'Sync idempotently to TMS & Ops',
    description:
      'Every outcome writes back synchronously with a deterministic Idempotency-Key so retries never double-reschedule. Operators see the full append-only audit trail and can step in anytime.',
    detail: '0 double bookings · full timeline',
  },
] as const

export default function LandingPage() {
  const [activeId, setActiveId] = useState(PREVIEW_SCENARIOS[0].id)
  const [summary, setSummary] = useState<ResolvedTicketSummary | null>(null)

  useEffect(() => {
    void fetchResolvedTickets()
      .then((res) => setSummary(res.summary))
      .catch(() => null)
  }, [])

  const scenario = PREVIEW_SCENARIOS.find((s) => s.id === activeId) ?? PREVIEW_SCENARIOS[0]
  const totalCount = summary?.total ?? 300
  const rescuedCount = summary?.rescued_count ?? 183
  const savedRate = totalCount > 0 ? ((rescuedCount / totalCount) * 100).toFixed(1) : '61.0'
  const costPerSave = summary?.cost_per_rescued_inr ?? 0.0851

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#111113]">
      <PublicNavbar />

      <main>
        <section className="border-b border-[#E5E5E0] bg-[#F7F7F5]">
          <div className="mx-auto grid max-w-[1280px] items-center gap-10 px-5 py-12 lg:grid-cols-12 lg:gap-12 lg:py-16">
            <div className="page-enter space-y-5 lg:col-span-6">
              <p className="font-mono-code text-[11px] font-semibold tracking-[0.1em] text-[#1D4ED8] uppercase">
                NDR Recovery · COD Operations
              </p>

              <h1 className="font-display text-[36px] leading-[1.08] font-bold tracking-[-0.035em] text-[#111113] sm:text-[46px]">
                Rescue failed COD deliveries before they turn into RTOs.
              </h1>

              <p className="max-w-lg text-[15px] leading-[1.6] text-[#52525B]">
                Reach unreachable or address-blocked customers in their own language, verify
                serviceability and delivery slots automatically, and sync confirmed updates back to
                your transport system with zero duplicates.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/ops"
                  className="inline-flex h-10 items-center gap-2 rounded-md bg-[#1D4ED8] px-5 text-[13px] font-semibold text-white transition hover:bg-[#1E40AF]"
                >
                  Open Ops Console
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/chat"
                  className="inline-flex h-10 items-center rounded-md border border-[#D4D4CE] bg-white px-5 text-[13px] font-medium text-[#111113] transition hover:border-[#A1A1AA] hover:bg-[#F2F2EE]"
                >
                  Try Customer Chat
                </Link>
              </div>

              <p className="pt-1 text-[12px] text-[#71717A]">
                Evaluating the platform?{' '}
                <Link
                  to="/login"
                  className="font-medium text-[#111113] underline decoration-[#D4D4CE] underline-offset-4 transition hover:text-[#1D4ED8] hover:decoration-[#1D4ED8]"
                >
                  Sign in with the demo operator account
                </Link>{' '}
                to choose your workspace.
              </p>
            </div>

            <div className="page-enter lg:col-span-6">
              <div className="overflow-hidden rounded-lg border border-[#E5E5E0] bg-white">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E5E0] bg-[#F7F7F5] px-4 py-2.5">
                  <div className="flex items-center gap-1" role="tablist" aria-label="Preview cases">
                    {PREVIEW_SCENARIOS.map((item) => {
                      const active = item.id === scenario.id
                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setActiveId(item.id)}
                          className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                            active
                              ? 'bg-white text-[#111113] ring-1 ring-[#D4D4CE]'
                              : 'text-[#52525B] hover:text-[#111113]'
                          }`}
                        >
                          {item.label}
                        </button>
                      )
                    })}
                  </div>
                  <span className="font-mono-code text-[11px] text-[#71717A]">{scenario.awb}</span>
                </div>

                <div className="grid divide-y divide-[#E5E5E0] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
                  <div className="whatsapp-canvas flex flex-col justify-between p-4">
                    <div className="mb-3 flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-[#111113]">{scenario.brand} Support</span>
                      <span className="rounded-md border border-[#E5E5E0] bg-white/90 px-1.5 py-0.5 text-[10px] font-medium text-[#52525B]">
                        {scenario.language}
                      </span>
                    </div>
                    <div className="space-y-2.5 text-[12px] leading-snug">
                      <div className="ml-auto max-w-[92%] rounded-lg rounded-tr-none border border-[#C6E8BF] bg-[#D9FDD3] px-3 py-2 text-[#111113]">
                        {scenario.customerMsg}
                      </div>
                      <div className="mr-auto max-w-[92%] rounded-lg rounded-tl-none border border-[#E5E5E0] bg-white px-3 py-2 text-[#111113]">
                        {scenario.agentMsg}
                      </div>
                    </div>
                    <p className="font-mono-code mt-3 text-[10px] text-[#52525B]">
                      {scenario.cod} · Verified reply
                    </p>
                  </div>

                  <div className="flex flex-col justify-between bg-white p-4">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono-code text-[10px] font-semibold tracking-[0.06em] text-[#71717A] uppercase">
                          TMS Write-Back
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-md border border-[#ABEFC6] bg-[#ECFDF3] px-2 py-0.5 text-[10px] font-medium text-[#067647]">
                          <Check className="h-3 w-3" />
                          Idempotent
                        </span>
                      </div>

                      <div className="mt-3 rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-2.5 py-2">
                        <p className="font-mono-code text-[11px] font-medium text-[#111113]">
                          <span className="text-[#1D4ED8]">{scenario.method}</span>{' '}
                          <span className="break-all">{scenario.endpoint}</span>
                        </p>
                      </div>

                      <div className="mt-3 divide-y divide-[#F2F2EE] text-[11px]">
                        {Object.entries(scenario.payload).map(([k, v]) => (
                          <div key={k} className="flex items-center justify-between gap-2 py-1.5">
                            <span className="font-mono-code text-[#71717A]">{k}</span>
                            <span className="font-mono-code text-right font-medium text-[#111113]">
                              {v}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-[#E5E5E0] pt-3 text-[11px]">
                      <span className="text-[#71717A]">Outcome</span>
                      <span className="font-medium text-[#067647]">{scenario.badge}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1280px] px-5 pt-8 pb-4">
          <div className="overflow-hidden rounded-lg border border-[#E5E5E0] bg-white">
            <div className="grid grid-cols-2 divide-y divide-[#E5E5E0] sm:grid-cols-4 sm:divide-x sm:divide-y-0">
              <div className="px-5 py-5">
                <p className="font-mono-code text-[10px] font-semibold tracking-[0.08em] text-[#71717A] uppercase">
                  Rescued Rate
                </p>
                <p className="font-mono-code mt-1.5 text-[28px] font-semibold tracking-tight text-[#111113]">
                  {savedRate}%
                </p>
                <p className="mt-0.5 text-[12px] text-[#52525B]">
                  {rescuedCount} of {totalCount} orders saved
                </p>
              </div>
              <div className="px-5 py-5">
                <p className="font-mono-code text-[10px] font-semibold tracking-[0.08em] text-[#71717A] uppercase">
                  Cost / Rescue
                </p>
                <p className="font-mono-code mt-1.5 text-[28px] font-semibold tracking-tight text-[#111113]">
                  ₹{costPerSave.toFixed(3)}
                </p>
                <p className="mt-0.5 text-[12px] text-[#52525B]">vs ₹150–₹200 RTO loss</p>
              </div>
              <div className="px-5 py-5">
                <p className="font-mono-code text-[10px] font-semibold tracking-[0.08em] text-[#71717A] uppercase">
                  First Contact
                </p>
                <p className="font-mono-code mt-1.5 text-[28px] font-semibold tracking-tight text-[#111113]">
                  &lt;30 min
                </p>
                <p className="mt-0.5 text-[12px] text-[#52525B]">automated outreach window</p>
              </div>
              <div className="px-5 py-5">
                <p className="font-mono-code text-[10px] font-semibold tracking-[0.08em] text-[#71717A] uppercase">
                  Double Bookings
                </p>
                <p className="font-mono-code mt-1.5 text-[28px] font-semibold tracking-tight text-[#067647]">
                  0
                </p>
                <p className="mt-0.5 text-[12px] text-[#52525B]">idempotent write enforcement</p>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1280px] px-5 py-12">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono-code text-[11px] font-semibold tracking-[0.08em] text-[#71717A] uppercase">
                How It Works
              </p>
              <h2 className="font-display mt-1 text-[24px] font-bold tracking-[-0.02em] text-[#111113]">
                End-to-end recovery specification
              </h2>
            </div>
            <Link
              to="/guardrails"
              className="text-[13px] font-medium text-[#1D4ED8] hover:underline"
            >
              Inspect safety guardrails →
            </Link>
          </div>

          <div className="overflow-hidden rounded-lg border border-[#E5E5E0] bg-white">
            <div className="divide-y divide-[#E5E5E0]">
              {SPEC_ROWS.map((row) => (
                <div
                  key={row.index}
                  className="grid gap-3 px-6 py-5 md:grid-cols-12 md:items-center md:gap-6"
                >
                  <div className="flex items-center gap-4 md:col-span-4">
                    <span className="font-mono-code text-[13px] font-semibold text-[#1D4ED8]">
                      {row.index}
                    </span>
                    <h3 className="font-display text-[15px] font-semibold text-[#111113]">
                      {row.title}
                    </h3>
                  </div>
                  <p className="text-[13px] leading-relaxed text-[#52525B] md:col-span-6">
                    {row.description}
                  </p>
                  <div className="md:col-span-2 md:text-right">
                    <span className="font-mono-code inline-block rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-2 py-1 text-[10px] font-medium text-[#3F3F46]">
                      {row.detail}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E5E5E0] bg-white">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-5 py-5 text-[12px] text-[#52525B]">
          <p className="font-medium text-[#111113]">Dellivery NDR Operations</p>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/ops" className="hover:text-[#111113]">
              Ops Console
            </Link>
            <Link to="/chat" className="hover:text-[#111113]">
              Customer Chat
            </Link>
            <Link to="/guardrails" className="hover:text-[#111113]">
              Guardrails
            </Link>
            <Link to="/setup" className="hover:text-[#111113]">
              Developer Setup
            </Link>
            <a
              href={GITHUB_URL}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 hover:text-[#111113]"
            >
              GitHub
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
