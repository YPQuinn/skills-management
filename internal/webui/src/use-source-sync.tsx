import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { syncSourceSkills } from './sync-api'
import type { SyncActionResult, SyncBatchResult } from './sync-api'
import { SyncResultBadge, SyncStatusBadge } from './sync-status'
import { syncResultNeedsAttention } from './sync-status-policy'
import { useNotifySuccess } from './notify-success'
import { useLocale } from './locale-context'
import { isAbortError, resourcePath } from './api'

export interface SourceSyncState {
  syncing: boolean
  error: unknown | null
  run: () => void
}

// A run's outcomes are news, not state: they describe a moment that has
// already passed. The toast carries them, and what the run left behind is
// read back off the refreshed Skills instead.
export function useSourceSync(sourceId: number | null, onSynced?: () => void): SourceSyncState {
  const { t } = useLocale()
  const notifySuccess = useNotifySuccess()
  const [syncing, setSyncing] = useState(false)
  const [error, setError] = useState<unknown | null>(null)
  const inflight = useRef<AbortController | null>(null)

  useEffect(() => () => inflight.current?.abort(), [])

  const run = () => {
    if (sourceId === null) return
    inflight.current?.abort()
    const controller = new AbortController()
    inflight.current = controller
    setSyncing(true)
    setError(null)
    void (async () => {
      try {
        const data = await syncSourceSkills(sourceId, controller.signal)
        if (inflight.current === controller) reportRun(data, t, notifySuccess)
        onSynced?.()
      } catch (err: unknown) {
        if (isAbortError(err)) return
        if (inflight.current === controller) setError(err)
      } finally {
        if (inflight.current === controller) setSyncing(false)
      }
    })()
  }

  return { syncing, error, run }
}

// A toast this wide holds a few rows before it becomes a wall; the Skills
// index is the place to read a long list.
const MAX_TOAST_ITEMS = 5

// Best outcome first, so a run's headline is what moved rather than what
// did not. Empty buckets are dropped — in a 360px toast a run of zeros
// costs three lines and says nothing.
const RESULT_TALLY_ORDER: SyncActionResult[] = [
  'updated',
  'accepted_source',
  'kept_store',
  'rolled_back',
  'no_op',
  'skipped',
  'blocked',
  'failed',
]

function reportRun(
  data: SyncBatchResult,
  t: ReturnType<typeof useLocale>['t'],
  notifySuccess: ReturnType<typeof useNotifySuccess>,
) {
  const attention = data.items.filter((item) => syncResultNeedsAttention(item.result))
  const shown = attention.slice(0, MAX_TOAST_ITEMS)
  const buckets = RESULT_TALLY_ORDER.filter((result) => data.summary[result] > 0)

  notifySuccess(t('toastSynced'), {
    // Anything asking the reader to act has to outlast a five-second glance.
    ...(attention.length > 0 ? { timeout: 0 } : {}),
    description: (
      <div className="space-y-2">
        {data.items.length === 0 ? (
          <p>{t('batchNoBoundSkills')}</p>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5">
            {buckets.map((result) => (
              <SyncResultBadge
                key={result}
                result={result}
                count={data.summary[result]}
                size="sm"
              />
            ))}
          </div>
        )}
        {shown.length > 0 && (
          <ul className="space-y-1.5">
            {shown.map((item) => (
              <li key={item.skill_id} className="flex flex-wrap items-center gap-2">
                <Link
                  to={`${resourcePath('/skills', item.skill_id, item.slug)}?tab=synchronization`}
                  className="font-medium text-[var(--tone-ink)] underline underline-offset-2"
                >
                  {item.slug}
                </Link>
                <SyncStatusBadge status={item.status} size="sm" />
                {item.message && <span className="text-[length:var(--tone-text-xs)]">{item.message}</span>}
              </li>
            ))}
          </ul>
        )}
        {attention.length > shown.length && (
          <p>{t('batchSyncMoreItems', { count: attention.length - shown.length })}</p>
        )}
      </div>
    ),
  })
}
