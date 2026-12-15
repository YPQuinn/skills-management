// The Sync Status card, the Latest Sync Action card, and the staleness,
// action-error, and outcome callouts of the Skill Synchronization tab.
import type { ReactNode } from 'react'
import { Clock } from 'lucide-react'
import { ToneBadge } from '@/components/ui/badge'
import { ToneCallout } from '@/components/ui/callout'
import { ToneCard } from '@/components/ui/card'
import { ToneCollapsible } from '@/components/ui/collapsible'
import { StatusLabel } from './status-label'
import { CopyableField } from './copyable-path'
import { SyncStatusBadge, SyncResultBadge } from './sync-status'
import { isSuccessfulSyncResult, isSyncStatus, syncActionKey, syncConclusionKey } from './sync-status-policy'
import type { Skill } from './skill-api'
import type { SyncItemResult } from './sync-api'
import { useLocale } from './locale-context'
import { TermTooltip } from './term-tooltip'

interface SyncStatePanelProps {
  skill: Skill
  outcome: SyncItemResult | null
  actionError: unknown | null
}

function outcomeTone(result: string): 'success' | 'warning' | 'destructive' {
  if (isSuccessfulSyncResult(result)) return 'success'
  if (result === 'failed') return 'destructive'
  return 'warning'
}

// A label over its value; the cards hold only these, never a framed block.
function Fact({ label, children, danger }: { label: string; children: ReactNode; danger?: boolean }) {
  return (
    <div>
      <div className="text-[var(--tone-ink-muted)]">{label}</div>
      <div className={`mt-0.5 break-all ${danger ? 'text-[var(--tone-danger-ink)]' : 'tone-tabular text-[var(--tone-ink)]'}`}>
        {children}
      </div>
    </div>
  )
}

export function SyncStatePanel({ skill, outcome, actionError }: SyncStatePanelProps) {
  const { t, formatTime, getErrorMessage } = useLocale()
  const last = skill.last_sync
  const actionLabel = last && syncActionKey[last.action] ? t(syncActionKey[last.action]) : (last?.action ?? '')
  const status = skill.sync_status
  const conclusionKey = isSyncStatus(status) ? syncConclusionKey[status] : undefined

  return (
    <div className="space-y-4 text-[length:var(--tone-text-caption)]">
      {status === 'conflict' ? (
        <ToneCallout tone="destructive" title={t('alertSyncConflict')}>
          {t('syncConclusionConflict')}
        </ToneCallout>
      ) : (
        conclusionKey && <div className="text-[var(--tone-ink)]">{t(conclusionKey)}</div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <ToneCard className="space-y-3 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[var(--tone-ink-muted)]">{t('labelSyncStatus')}</span>
            <SyncStatusBadge status={skill.sync_status} />
            {skill.sync_stale && (
              <StatusLabel icon={Clock} tone="warning">
                {t('statusSyncStale')}
              </StatusLabel>
            )}
          </div>
          <Fact label={t('labelSyncCheckedAt')}>{formatTime(skill.sync_checked_at)}</Fact>
        </ToneCard>

        <ToneCard className="space-y-3 p-4">
          <h2 className="text-[length:var(--tone-text-base)] font-semibold text-[var(--tone-ink)]">{t('latestSyncTitle')}</h2>
          {last ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <ToneBadge tone="neutral" size="sm">
                  {actionLabel}
                </ToneBadge>
                <SyncResultBadge result={last.result} />
              </div>
              <Fact label={t('labelSyncStarted')}>{formatTime(last.started_at)}</Fact>
              <Fact label={t('labelSyncCompleted')}>{formatTime(last.completed_at)}</Fact>
              {last.error && (
                <Fact label={t('labelSyncError')} danger>
                  {last.error}
                </Fact>
              )}
            </>
          ) : (
            <div className="text-[var(--tone-ink-muted)]">{t('noSyncYet')}</div>
          )}
        </ToneCard>
      </div>

      <ToneCollapsible trigger={t('digestDetails')} className="-mx-2.5">
        <div className="grid gap-3 px-2.5 pt-2 sm:grid-cols-2">
          <CopyableField label={t('labelStoreDigest')} value={skill.store_digest} />
          <CopyableField
            label={<TermTooltip term={t('labelBaselineDigest')} tip={t('tipBaseline')} />}
            value={skill.baseline_digest}
          />
          {last && (
            <>
              <CopyableField label={t('labelSyncBeforeDigest')} value={last.before_digest} />
              <CopyableField label={t('labelSyncAfterDigest')} value={last.after_digest} />
              <CopyableField label={t('labelSyncRevision')} value={last.revision} />
            </>
          )}
        </div>
      </ToneCollapsible>

      {skill.sync_stale && (
        <ToneCallout tone="warning" title={t('statusSyncStale')}>
          {t('staleNotice')}
        </ToneCallout>
      )}

      {actionError !== null && (
        <ToneCallout tone="destructive" title={t('alertSyncActionFailed')}>
          {getErrorMessage(actionError, 'errSyncingSkillFailed')}
        </ToneCallout>
      )}

      {outcome !== null && (
        <ToneCallout tone={outcomeTone(outcome.result)} title={t('alertSyncOutcome')}>
          <span className="inline-flex flex-wrap items-center gap-2">
            <SyncResultBadge result={outcome.result} />
            {outcome.status && <SyncStatusBadge status={outcome.status} />}
          </span>
          {outcome.message && <span className="mt-1 block break-all">{outcome.message}</span>}
        </ToneCallout>
      )}
    </div>
  )
}
