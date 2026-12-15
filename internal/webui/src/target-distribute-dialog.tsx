// Distribute with a dry-run first: the button fetches the plan, the dialog
// lists what would change, and only the confirm button reconciles for real.
import { useState } from 'react'
import { Send } from 'lucide-react'
import { ToneButton } from '@/components/ui/button'
import { ToneCallout } from '@/components/ui/callout'
import { ToneDialog } from '@/components/ui/dialog'
import { ToneSpinner } from '@/components/ui/spinner'
import { distributeTarget, type DistributionItemResult, type DistributionResult } from './distribution-api'
import type { DictionaryKey } from './locale-dictionary'
import { outcomeKey } from './target-distribution-labels'
import { useLocale, type LocaleContextType } from './locale-context'
import { useNotifySuccess, type NotifyOptions } from './notify-success'
import { isAbortError } from './api'
import { useAbortSlot } from './use-abort-slot'

const PLAN_GROUPS: { key: DictionaryKey; results: string[] }[] = [
  { key: 'planWillCreate', results: ['created'] },
  { key: 'planWillRemove', results: ['removed'] },
  { key: 'planBlocked', results: ['blocked_conflict', 'blocked_broken', 'ownership_lost', 'failed'] },
  { key: 'planNoChange', results: ['no_op', 'adopted'] },
]

const BLOCKED_REASON: Record<string, DictionaryKey> = {
  blocked_conflict: 'itemResultBlockedConflict',
  blocked_broken: 'itemResultBlockedBroken',
  ownership_lost: 'itemResultOwnershipLost',
  failed: 'itemResultFailed',
}

function PlanList({ plan }: { plan: DistributionResult }) {
  const { t } = useLocale()
  const groups = PLAN_GROUPS.map((group) => ({
    ...group,
    items: plan.items.filter((item) => group.results.includes(item.result)),
  })).filter((group) => group.items.length > 0)

  const line = (item: DistributionItemResult) =>
    BLOCKED_REASON[item.result] ? `${item.slug} · ${t(BLOCKED_REASON[item.result])}` : item.slug
  return (
    <div className="space-y-3">
      {plan.error && (
        <ToneCallout tone="destructive" title={t('alertDistributionActionFailed')}>
          {plan.error}
        </ToneCallout>
      )}
      {groups.length === 0 ? (
        !plan.error && (
          <p className="text-[length:var(--tone-text-caption)] text-[var(--tone-ink-muted)]">{t('emptyDistributionItems')}</p>
        )
      ) : (
        groups.map((group) => (
          <section key={group.key} className="space-y-1">
            <h3 className="text-[length:var(--tone-text-sm)] font-semibold text-[var(--tone-ink)]">
              {t(group.key, { count: group.items.length })}
            </h3>
            <ul className="space-y-0.5 font-mono text-[length:var(--tone-text-xs)] text-[var(--tone-ink-muted)]">
              {group.items.map((item) => (
                <li key={`${item.skill_id}:${item.slug}`}>{line(item)}</li>
              ))}
            </ul>
          </section>
        ))
      )}
    </div>
  )
}

function summaryText(result: DistributionResult, t: LocaleContextType['t']): string {
  const s = result.summary
  const blocked = s.blocked_conflict + s.blocked_broken + s.ownership_lost
  const parts = [
    t(outcomeKey(result.outcome)),
    s.created ? t('summaryCreated', { count: s.created }) : '',
    s.removed ? t('summaryRemoved', { count: s.removed }) : '',
    blocked ? t('summaryBlocked', { count: blocked }) : '',
    s.failed ? t('summaryFailed', { count: s.failed }) : '',
  ]
  return parts.filter(Boolean).join(' · ')
}

// Anything short of a full success stays up until dismissed, in the tone of
// its worst outcome, so a blocked or failed run is never read as done.
function outcomeTone(outcome: DistributionResult['outcome']): NotifyOptions {
  if (outcome === 'succeeded') return {}
  return { tone: outcome === 'failed' ? 'error' : 'warning', timeout: 0 }
}

export function TargetDistributeAction({
  targetId,
  disabled,
  onDistributed,
}: {
  targetId: number
  disabled: boolean
  onDistributed: () => void
}) {
  const { t, getErrorMessage } = useLocale()
  const notify = useNotifySuccess()
  const request = useAbortSlot()
  const [open, setOpen] = useState(false)
  const [plan, setPlan] = useState<DistributionResult | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<unknown | null>(null)

  const openPlan = () => {
    setPlan(null)
    setError(null)
    setOpen(true)
    distributeTarget(targetId, true, request.start())
      .then(setPlan)
      .catch((err: unknown) => !isAbortError(err) && setError(err))
  }

  const close = () => {
    if (pending) return
    request.abort()
    setOpen(false)
  }

  const confirm = async () => {
    setPending(true)
    setError(null)
    try {
      const result = await distributeTarget(targetId, false, request.start())
      setOpen(false)
      notify(t('toastDistributed'), { description: summaryText(result, t), ...outcomeTone(result.outcome) })
      onDistributed()
    } catch (err: unknown) {
      if (!isAbortError(err)) setError(err)
    } finally {
      setPending(false)
    }
  }

  const changes = plan ? plan.summary.created + plan.summary.removed : 0

  return (
    <>
      <ToneButton size="sm" disabled={disabled} onClick={openPlan}>
        <Send strokeWidth={1.5} aria-hidden />
        {t('btnDistribute')}
      </ToneButton>
      <ToneDialog
        role="alertdialog"
        open={open}
        title={t('distributeDialogTitle')}
        description={t('distributeDialogDesc')}
        // A Distribution in flight cannot be dismissed.
        closeDisabled={pending}
        onClose={close}
        footer={
          <>
            <ToneButton variant="secondary" size="sm" disabled={pending} onClick={close}>
              {t('btnCancel')}
            </ToneButton>
            <ToneButton size="sm" disabled={changes === 0} loading={pending} onClick={confirm}>
              {pending ? t('btnDistributing') : t('btnConfirmDistribute')}
            </ToneButton>
          </>
        }
      >
        <div className="space-y-3">
          {plan === null && error === null && <ToneSpinner size="sm" label={t('previewLoading')} />}
          {plan !== null && <PlanList plan={plan} />}
          {error !== null && (
            <ToneCallout tone="destructive" title={t('alertDistributionActionFailed')}>
              {getErrorMessage(error, 'errDistributingTargetFailed')}
            </ToneCallout>
          )}
        </div>
      </ToneDialog>
    </>
  )
}
