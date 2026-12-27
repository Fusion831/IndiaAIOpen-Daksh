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
  return (
    <div
      role={interactive ? 'button' : undefined}
      tabIndex={interactive ? 0 : undefined}
      onClick={onClick}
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
      className={`rounded-lg border bg-white transition-colors duration-150 ${
        selected
          ? 'border-[#1D4ED8] ring-1 ring-[#1D4ED8]'
          : 'border-[#E5E5E0] hover:border-[#D4D4CE]'
      } ${
        interactive
          ? 'cursor-pointer focus-visible:border-[#1D4ED8] focus-visible:ring-2 focus-visible:ring-[#BFDBFE] focus-visible:outline-none'
          : ''
      } ${className}`}
    >
      {children}
    </div>
  )
}
