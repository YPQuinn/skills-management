import type { ComponentType, ReactNode } from 'react'

export type StatusTone = 'muted' | 'info' | 'warning' | 'error'
export type StatusSize = 'sm' | 'md'
// Any Lucide icon fits: StatusLabel sets its size and 1.5px stroke.
export type StatusIcon = ComponentType<{ className?: string; strokeWidth?: number }>

const TONE: Record<StatusTone, string> = {
  muted: 'text-[var(--tone-ink-muted)]',
  info: 'text-[var(--tone-info-ink)]',
  warning: 'text-[var(--tone-warning-ink)]',
  error: 'text-[var(--tone-danger-ink)]',
}

export function StatusLabel({
  icon: Icon,
  tone,
  size = 'sm',
  className,
  children,
}: {
  icon: StatusIcon
  tone: StatusTone
  size?: StatusSize
  className?: string
  children: ReactNode
}) {
  return (
    <span
      className={[
        'inline-flex shrink-0 items-center gap-1 whitespace-nowrap',
        size === 'md' ? 'text-[length:var(--tone-text-sm)]' : 'text-[length:var(--tone-text-xs)]',
        TONE[tone],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <Icon className={size === 'md' ? 'size-3.5 shrink-0' : 'size-3 shrink-0'} strokeWidth={1.5} />
      {children}
    </span>
  )
}
