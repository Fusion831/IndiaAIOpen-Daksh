import { getStatusDisplay, type ToneDot } from '../labels'

const DOT_STYLES: Record<ToneDot, string> = {
  emerald: 'bg-[#34D399]',
  amber: 'bg-[#FCD34D]',
  rose: 'bg-[#FCA5A5]',
  slate: 'bg-[#94A3B8]',
  neutral: 'bg-[#7D8596]',
}

const PILL_STYLES: Record<ToneDot, string> = {
  emerald: 'border-[#1E4433] bg-[#0F241A] text-[#6EE7B7]',
  amber: 'border-[#4A3B1E] bg-[#241D0F] text-[#FCD34D]',
  rose: 'border-[#4D2228] bg-[#241114] text-[#FCA5A5]',
  slate: 'border-[#2C3340] bg-[#191E26] text-[#CBD5E1]',
  neutral: 'border-[#262B36] bg-[#181B22] text-[#9CA3AF]',
}

interface StatusPillProps {
  status: string | null | undefined
  customLabel?: string
}

export default function StatusPill({ status, customLabel }: StatusPillProps) {
  const display = getStatusDisplay(status)
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium whitespace-nowrap ${PILL_STYLES[display.tone]}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${DOT_STYLES[display.tone]}`} />
      {customLabel ?? display.label}
    </span>
  )
}
