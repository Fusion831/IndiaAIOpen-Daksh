import { useLanguage } from '../context/useLanguage'
import { UI_STRINGS } from '../i18n'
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
  const ariaLabel = UI_STRINGS[language].common.languageSelectorAria

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="inline-flex shrink-0 items-center rounded-md border border-[#E5E5E0] bg-[#F2F2EE] p-0.5"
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
            className={`cursor-pointer rounded-[4px] font-medium whitespace-nowrap transition ${
              compact ? 'px-2 py-1 text-[11px]' : 'px-2.5 py-1 text-[12px]'
            } ${
              active
                ? 'bg-white text-[#111113] shadow-2xs ring-1 ring-[#E5E5E0]'
                : 'text-[#52525B] hover:text-[#111113]'
            }`}
          >
            {opt.label}
          </button>
        )
      })}
    </div>
  )
}
