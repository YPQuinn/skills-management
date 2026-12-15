// Distribute with a dry-run first: the button fetches the plan, the dialog
// lists what would change, and only the confirm button reconciles for real.
import { useState } from 'react'
import { Alert, AlertTitle, AlertDescription } from '@appica/ui-react/alert'
import { Button } from '@appica/ui-react/button'
import { Spinner } from '@appica/ui-react/spinner'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogBody,
  AlertDialogFooter,
} from '@appica/ui-react/alert-dialog'
import { Send } from '@appica/icons-react'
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
        <Alert variant="error">
          <AlertTitle>{t('alertDistributionActionFailed')}</AlertTitle>
          <AlertDescription>{plan.error}</AlertDescription>
        </Alert>
      )}
      {groups.length === 0 ? (
        !plan.error && <p className="text-sm text-foreground-muted">{t('emptyDistributionItems')}</p>
      ) : (
        groups.map((group) => (
          <section key={group.key} className="space-y-1">
            <h3 className="text-sm font-semibold">{t(group.key, { count: group.items.length })}</h3>
            <ul className="space-y-0.5 font-mono text-xs text-foreground-muted">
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
      <Button size="sm" variant="primary" disabled={disabled} focusableWhenDisabled onClick={openPlan}>
        <Send data-icon="start" />
        {t('btnDistribute')}
      </Button>
      <AlertDialog open={open} onOpenChange={(next) => !next && close()}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('distributeDialogTitle')}</AlertDialogTitle>
            <AlertDialogDescription>{t('distributeDialogDesc')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogBody className="space-y-3">
            {plan === null && error === null && (
              <div className="flex items-center gap-2 text-sm text-foreground-muted">
                <Spinner className="text-xl" aria-label={t('previewLoading')} />
                {t('previewLoading')}
              </div>
            )}
            {plan !== null && <PlanList plan={plan} />}
            {error !== null && (
              <Alert variant="error">
                <AlertTitle>{t('alertDistributionActionFailed')}</AlertTitle>
                <AlertDescription>{getErrorMessage(error, 'errDistributingTargetFailed')}</AlertDescription>
              </Alert>
            )}
          </AlertDialogBody>
          <AlertDialogFooter>
            <Button variant="soft" disabled={pending} onClick={close}>
              {t('btnCancel')}
            </Button>
            <Button variant="primary" disabled={pending || changes === 0} focusableWhenDisabled onClick={confirm}>
              {pending && <Spinner data-icon="start" currentColor className="text-[1.2em]" />}
              {pending ? t('btnDistributing') : t('btnConfirmDistribute')}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
