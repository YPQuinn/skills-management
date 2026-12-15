// The Source's batch synchronization. The action sits in the Inventory
// toolbar beside Check — both are things you do to this Source — while
// everything the run has to say renders as one block below that toolbar:
// the bound Skills' Sync Status, a Conflict that blocks it, and the
// outcomes of the last run. The run state lives in useSourceSync so one
// POST can drive a button and a status block in two different rows.
import { Alert, AlertIcon, AlertTitle, AlertDescription } from '@appica/ui-react/alert'
import { Button } from '@appica/ui-react/button'
import { Spinner } from '@appica/ui-react/spinner'
import { Tooltip, TooltipTrigger, TooltipContent } from '@appica/ui-react/tooltip'
import { ArrowsExchange, AlertTriangleFilled } from '@appica/icons-react'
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
    <Tooltip>
      <TooltipTrigger
        render={
          <Button variant="outline" size="sm" onClick={onRun} disabled={syncing} focusableWhenDisabled>
            {syncing ? (
              <Spinner data-icon="start" currentColor className="text-[1.2em]" />
            ) : (
              <ArrowsExchange data-icon="start" />
            )}
            {syncing ? t('btnSyncingBoundSkills') : t('btnSyncBoundSkills')}
          </Button>
        }
      />
      <TooltipContent className="max-w-xs">
        {t('sourceSyncDesc')}
        <div className="mt-1 opacity-80">
          {t('sourceSyncLastEvaluated')}: <RelativeTime value={lastEvaluatedAt} />
        </div>
      </TooltipContent>
    </Tooltip>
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
        <p className="text-sm text-foreground-muted">{t('sourceSyncNoneBound')}</p>
      ) : allInSync ? (
        <p className="text-sm text-foreground-muted">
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
        <Alert layout="inline" variant="error">
          <AlertIcon>
            <AlertTriangleFilled />
          </AlertIcon>
          <AlertTitle>{t('alertSyncConflict')}</AlertTitle>
          <AlertDescription>
            {t('sourceSyncConflictDesc', { count: summary.conflicts })}
          </AlertDescription>
        </Alert>
      )}

      {error !== null && (
        <Alert variant="error">
          <AlertTitle>{t('alertSyncSourceFailed')}</AlertTitle>
          <AlertDescription>{getErrorMessage(error, 'errSyncingSourceFailed')}</AlertDescription>
        </Alert>
      )}

    </div>
  )
}
