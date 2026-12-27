import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2, LayoutDashboard, MessageSquare } from 'lucide-react'
import PublicNavbar from '../components/PublicNavbar'
import { useAuth } from '../context/useAuth'

const CHOICES = [
  {
    to: '/ops',
    tag: '01 · Operations',
    title: 'Ops Control Tower',
    description:
      'High-density 3-pane desk with live shipment queue, customer conversation view, masked LLM log toggle, human takeover, and append-only TMS timeline.',
    bullets: ['Auto-loads active NDR queue', 'Live TMS write-back verification', 'Manual action overrides'],
    cta: 'Open Ops Console',
    icon: LayoutDashboard,
  },
  {
    to: '/chat',
    tag: '02 · Simulator',
    title: 'Customer Chat Workspace',
    description:
      'Test the assistant from a realistic WhatsApp mobile frame. Choose English, Hinglish, Hindi, or Tamil with 5 preset personas or create your own profile.',
    bullets: ['WhatsApp-style mobile chat', 'Live 6-digit pincode checks', 'Syncs straight to Ops queue'],
    cta: 'Launch Chat Simulator',
    icon: MessageSquare,
  },
  {
    to: '/resolved-tickets',
    tag: '03 · Archive',
    title: 'Resolved Tickets (300)',
    description:
      'Inspect every completed conversation across 5 brands and 4 languages with plain-English summaries, pagination, and full raw transcripts.',
    bullets: ['Paginated high-density table', 'Filter by outcome, brand, language', 'Side-by-side ticket summaries'],
    cta: 'Browse Resolved Tickets',
    icon: CheckCircle2,
  },
] as const

export default function WorkspaceChooserPage() {
  const { user } = useAuth()

  return (
    <div className="min-h-screen bg-[#F7F7F5] text-[#111113]">
      <PublicNavbar />

      <main className="mx-auto max-w-[1200px] px-5 py-14">
        <div className="page-enter mb-10 max-w-xl">
          <p className="font-mono-code text-[11px] font-semibold tracking-[0.08em] text-[#1D4ED8] uppercase">
            {user ? `Welcome, ${user.full_name}` : 'Select Workspace'}
          </p>
          <h1 className="font-display mt-1.5 text-[30px] font-bold tracking-[-0.025em] text-[#111113]">
            Where would you like to start?
          </h1>
          <p className="mt-2 text-[14px] text-[#52525B]">
            Choose a workspace card below. Hover to highlight any mode and switch back anytime from
            the navigation bar.
          </p>
        </div>

        <div className="group/arena grid gap-5 md:grid-cols-3">
          {CHOICES.map((item) => {
            const Icon = item.icon
            return (
              <Link
                key={item.to}
                to={item.to}
                className="workspace-card group/card flex flex-col justify-between rounded-lg border border-[#E5E5E0] bg-white p-6 hover:!z-10 hover:!-translate-y-1.5 hover:!scale-[1.015] hover:!border-[#1D4ED8] hover:!opacity-100 hover:shadow-[0_14px_30px_-14px_rgba(29,78,216,0.28)] focus-visible:!z-10 focus-visible:!-translate-y-1.5 focus-visible:!border-[#1D4ED8] focus-visible:!opacity-100 focus-visible:outline-none md:group-hover/arena:scale-[0.99] md:group-hover/arena:opacity-60"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-code text-[11px] font-medium text-[#71717A]">
                      {item.tag}
                    </span>
                    <span className="flex h-8 w-8 items-center justify-center rounded-md border border-[#E5E5E0] bg-[#F7F7F5] text-[#111113] transition group-hover/card:border-[#1D4ED8] group-hover/card:bg-[#1D4ED8] group-hover/card:text-white">
                      <Icon className="h-4 w-4" />
                    </span>
                  </div>

                  <h2 className="font-display mt-5 text-[20px] font-bold tracking-[-0.02em] text-[#111113]">
                    {item.title}
                  </h2>
                  <p className="mt-2 text-[13px] leading-relaxed text-[#52525B]">
                    {item.description}
                  </p>

                  <ul className="mt-5 space-y-2 border-t border-[#E5E5E0] pt-4 text-[12px] text-[#3F3F46]">
                    {item.bullets.map((bullet) => (
                      <li key={bullet} className="flex items-center gap-2">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#1D4ED8]" />
                        {bullet}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-7 flex items-center justify-between rounded-md border border-[#E5E5E0] bg-[#F7F7F5] px-4 py-2.5 text-[13px] font-semibold text-[#111113] transition group-hover/card:border-[#1D4ED8] group-hover/card:bg-[#1D4ED8] group-hover/card:text-white">
                  {item.cta}
                  <ArrowRight className="h-4 w-4 transition-transform group-hover/card:translate-x-0.5" />
                </div>
              </Link>
            )
          })}
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-4 text-[12px] text-[#71717A]">
          <Link to="/guardrails" className="hover:text-[#111113] hover:underline">
            Guardrails & PII Inspector
          </Link>
          <span>·</span>
          <Link to="/brands" className="hover:text-[#111113] hover:underline">
            Brand Policies
          </Link>
          <span>·</span>
          <Link to="/audit" className="hover:text-[#111113] hover:underline">
            Global Audit Trail
          </Link>
          <span>·</span>
          <Link to="/setup" className="hover:text-[#111113] hover:underline">
            Developer Setup & Docker Guide
          </Link>
        </div>
      </main>
    </div>
  )
}
