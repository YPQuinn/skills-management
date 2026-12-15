import type { ReactNode } from 'react'
import { ToneCollapsible } from '@/components/ui/collapsible'
import type { SourceDetail } from './source-api'
import { useLocale } from './locale-context'

function FactLine({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div>
      <span className="text-[var(--tone-ink-muted)]">{label}: </span>
      <span className="break-all text-[var(--tone-ink)]">{value}</span>
    </div>
  )
}

export function SourceFacts({ source }: { source: SourceDetail }) {
  const { t, formatTime } = useLocale()

  return (
    <ToneCollapsible className="max-w-xl" trigger={t('showSourceDetails')}>
      <div className="space-y-1 px-2.5 pt-1 pb-2 text-[length:var(--tone-text-caption)]">
        <FactLine label={t('colKind')} value={source.kind} />
        <FactLine label={t('labelRef')} value={source.ref || t('factRefDefault')} />
        {(source.kind === 'git' || Boolean(source.subpath)) && (
          <FactLine label={t('labelSubpath')} value={source.subpath || t('factSubpathDefault')} />
        )}
        {source.kind === 'git' && (
          <FactLine
            label={t('labelResolvedCommit')}
            value={<span className="font-mono">{source.last_commit || '—'}</span>}
          />
        )}
        <FactLine label={t('colLastChecked')} value={formatTime(source.last_checked_at)} />
      </div>
    </ToneCollapsible>
  )
}
