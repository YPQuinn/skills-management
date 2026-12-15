import type { ReactNode } from 'react'
import { ToneCopyButton } from '@/components/ui/copy-button'
import { useLocale } from './locale-context'

function CopyValueButton({ value }: { value: string }) {
  const { t } = useLocale()
  return <ToneCopyButton variant="ghost" size="icon-sm" value={value} aria-label={t('btnCopy')} />
}

export function CopyablePath({ value, className }: { value: string; className?: string }) {
  return (
    <span className={`inline-flex min-w-0 max-w-full items-center gap-1 ${className ?? ''}`}>
      <span className="min-w-0 truncate font-mono">{value}</span>
      <CopyValueButton value={value} />
    </span>
  )
}

export function CopyableField({ label, value }: { label: ReactNode; value?: string }) {
  return (
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0">
        <div className="text-[var(--tone-ink-muted)]">{label}</div>
        <div className="mt-0.5 break-all font-mono text-[length:var(--tone-text-xs)] text-[var(--tone-ink)]">{value || '—'}</div>
      </div>
      {value ? <CopyValueButton value={value} /> : null}
    </div>
  )
}
