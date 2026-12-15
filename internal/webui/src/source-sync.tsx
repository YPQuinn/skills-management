// The Source's batch synchronization. The action sits in the Inventory
// toolbar beside Check — both are things you do to this Source — while
// everything the run has to say renders as one block below that toolbar:
// the bound Skills' Sync Status, a Conflict that blocks it, and the
// outcomes of the last run. The run state lives in useSourceSync so one
// POST can drive a button and a status block in two different rows.
import { ArrowLeftRight } from 'lucide-react'
import { ToneButton } from '@/components/ui/button'
import { ToneCallout } from '@/components/ui/callout'
import { ToneTooltip } from '@/components/ui/tooltip'
import { SyncStatusBadge } from './sync-status'
import { summarizeBoundSync } from './source-sync-summary'
import { RelativeTime } from './relative-time'
import type { Skill } from './skill-api'
import { useLocale } from './locale-context'

export function SourceSyncButton({
  syncing,
  onRun,
  lastEvaluatedAt,
}: {
  syncing: boolean
  onRun: () => void
  lastEvaluatedAt?: string
}) {
  const { t } = useLocale()
  return (
    <ToneTooltip
      content={
        <span>
          {t('sourceSyncDesc')}
          <span className="mt-1 block text-[var(--tone-ink-muted)]">
            {t('sourceSyncLastEvaluated')}: <RelativeTime value={lastEvaluatedAt} />
          </span>
        </span>
      }
    >
      <ToneButton variant="secondary" size="sm" onClick={onRun} loading={syncing}>
        {!syncing && <ArrowLeftRight strokeWidth={1.5} aria-hidden />}
        {syncing ? t('btnSyncingBoundSkills') : t('btnSyncBoundSkills')}
      </ToneButton>
    </ToneTooltip>
  )
}

export function SourceSyncStatus({
  boundSkills,
  error,
}: {
  boundSkills: Skill[]
  error: unknown | null
}) {
  const { t, getErrorMessage } = useLocale()
  const summary = summarizeBoundSync(boundSkills)
  const allInSync =
    summary.total > 0 && summary.byStatus.length === 1 && summary.byStatus[0].status === 'in_sync'
  // Conflict is left to its Alert, which also says how to resolve it, and
  // the settled states carry no news worth a badge.
  const needsAttention = summary.byStatus.filter(
    ({ status }) => status !== 'conflict' && status !== 'in_sync' && status !== 'unbound',
  )

  return (
    <div className="space-y-3">
      {summary.total === 0 ? (
        <p className="text-[length:var(--tone-text-sm)] text-[var(--tone-ink-muted)]">{t('sourceSyncNoneBound')}</p>
      ) : allInSync ? (
        <p className="text-[length:var(--tone-text-sm)] text-[var(--tone-ink-muted)]">
          {t('sourceSyncAllInSync', { count: summary.total })}
        </p>
      ) : (
        needsAttention.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            {needsAttention.map(({ status, count }) => (
              <SyncStatusBadge key={status} status={status} count={count} size="sm" />
            ))}
          </div>
        )
      )}

      {summary.conflicts > 0 && (
        <ToneCallout tone="destructive" title={t('alertSyncConflict')}>
          {t('sourceSyncConflictDesc', { count: summary.conflicts })}
        </ToneCallout>
      )}

      {error !== null && (
        <ToneCallout tone="destructive" title={t('alertSyncSourceFailed')}>
          {getErrorMessage(error, 'errSyncingSourceFailed')}
        </ToneCallout>
      )}
    </div>
  )
}
