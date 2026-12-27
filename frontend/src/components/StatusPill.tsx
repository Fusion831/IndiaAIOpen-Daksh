import { useLanguage } from '../context/useLanguage'
import { getStatusDisplay, type ToneDot } from '../labels'

const PILL_STYLES: Record<ToneDot, string> = {
  emerald: 'border-[#ABEFC6] bg-[#ECFDF3] text-[#067647]',
  amber: 'border-[#FEDF89] bg-[#FFFAEB] text-[#B54708]',
  rose: 'border-[#FECDCA] bg-[#FEF3F2] text-[#B42318]',
  slate: 'border-[#BFDBFE] bg-[#EFF6FF] text-[#1E40AF]',
  neutral: 'border-[#E4E4E7] bg-[#F4F4F5] text-[#3F3F46]',
}

interface StatusPillProps {
  status: string | null | undefined
  customLabel?: string
}

export default function StatusPill({ status, customLabel }: StatusPillProps) {
  const { language } = useLanguage()
  const display = getStatusDisplay(status, language)
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${PILL_STYLES[display.tone]}`}
    >
      {customLabel ?? display.label}
    </span>
  )
}
