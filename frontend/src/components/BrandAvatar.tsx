import { BRAND_COLORS } from '../labels'

interface BrandAvatarProps {
  brand: string | null | undefined
  size?: 'sm' | 'md' | 'lg'
}

export default function BrandAvatar({ brand, size = 'md' }: BrandAvatarProps) {
  const name = brand?.trim() || 'DL'
  const palette = BRAND_COLORS[name] ?? {
    bg: 'bg-[#F4F4F5]',
    text: 'text-[#27272A]',
    ring: 'border-[#E4E4E7]',
  }
  const words = name.split(/\s+/).filter(Boolean)
  const initials =
    words.length >= 2
      ? `${words[0][0]}${words[1][0]}`.toUpperCase()
      : name.slice(0, 2).toUpperCase()

  const sizeClass =
    size === 'sm'
      ? 'h-6 w-6 rounded-md text-[10px]'
      : size === 'lg'
        ? 'h-9 w-9 rounded-md text-[12px]'
        : 'h-7 w-7 rounded-md text-[11px]'

  return (
    <span
      className={`font-display inline-flex shrink-0 items-center justify-center border font-semibold tracking-tight ${sizeClass} ${palette.bg} ${palette.text} ${palette.ring}`}
    >
      {initials}
    </span>
  )
}
