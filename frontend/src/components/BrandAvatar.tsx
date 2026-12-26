import { BRAND_COLORS } from '../labels'

interface BrandAvatarProps {
  brand: string | null | undefined
  size?: 'sm' | 'md' | 'lg'
}

export default function BrandAvatar({ brand, size = 'md' }: BrandAvatarProps) {
  const name = brand?.trim() || 'DL'
  const palette = BRAND_COLORS[name] ?? {
    bg: 'bg-[#1C2028]',
    text: 'text-[#E5E7EB]',
    ring: 'border-[#2E3440]',
  }
  const words = name.split(/\s+/).filter(Boolean)
  const initials =
    words.length >= 2
      ? `${words[0][0]}${words[1][0]}`.toUpperCase()
      : name.slice(0, 2).toUpperCase()

  const sizeClass =
    size === 'sm'
      ? 'h-6 w-6 rounded-[6px] text-[10px]'
      : size === 'lg'
        ? 'h-10 w-10 rounded-[10px] text-[12px]'
        : 'h-8 w-8 rounded-[8px] text-[11px]'

  return (
    <span
      className={`font-display inline-flex shrink-0 items-center justify-center border font-semibold tracking-tight ${sizeClass} ${palette.bg} ${palette.text} ${palette.ring}`}
    >
      {initials}
    </span>
  )
}
