import { useLanguage } from '../context/useLanguage'
import type { LanguageCode } from '../types'

const OPTIONS: { code: LanguageCode; label: string }[] = [
  { code: 'en', label: 'EN' },
  { code: 'hinglish', label: 'Hinglish' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'ta', label: 'தமிழ்' },
]

interface LanguageSwitcherProps {
  compact?: boolean
}

export default function LanguageSwitcher({ compact = false }: LanguageSwitcherProps) {
  const { language, setLanguage } = useLanguage()

  return (
    <div
      role="radiogroup"
      aria-label="Website language"
      className="inline-flex items-center rounded-[8px] border border-[#232730] bg-[#101216] p-0.5"
    >
      {OPTIONS.map((opt) => {
        const active = language === opt.code
        return (
          <button
            key={opt.code}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => setLanguage(opt.code)}
            className={`cursor-pointer rounded-[6px] font-medium transition-colors duration-150 ${
              compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1 text-[11px]'
            } ${
              active
                ? 'bg-[#F3F4F6] text-[#0A0B0E]'
                : 'text-[#9CA3AF] hover:text-[#F3F4F6]'
            }`}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
