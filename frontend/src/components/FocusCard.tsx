import type { MouseEventHandler, ReactNode } from 'react'

interface FocusCardProps {
  children: ReactNode
  className?: string
  selected?: boolean
  interactive?: boolean
  onClick?: MouseEventHandler<HTMLDivElement>
}

export default function FocusCard({
  children,
  className = '',
  selected = false,
  interactive = false,
  onClick,
}: FocusCardProps) {
  const handleMouseMove = (event: React.MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    event.currentTarget.style.setProperty('--mx', `${x}px`)
    event.currentTarget.style.setProperty('--my', `${y}px`)
  }

  return (
    <div
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onKeyDown={
        interactive && onClick
          ? (event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault()
                onClick(event as unknown as React.MouseEvent<HTMLDivElement>)
              }
            }
          : undefined
      }
      className={`focus-card-surface rounded-[14px] border ${
        selected
          ? 'border-[#3A404D] bg-[#1C2028]'
          : 'border-[#232730] bg-[#15181E] hover:border-[#3A404D] hover:bg-[#191D24]'
      } ${
        interactive
          ? 'cursor-pointer hover:-translate-y-[1px] focus-visible:border-[#F3F4F6]/60 focus-visible:ring-2 focus-visible:ring-white/20 focus-visible:outline-none'
          : ''
      } ${className}`}
    >
      {selected && (
        <span className="pointer-events-none absolute top-2.5 bottom-2.5 left-0 w-[2px] rounded-r-full bg-[#F3F4F6]" />
      )}
      <div className="relative z-[1]">{children}</div>
    </div>
  )
}
