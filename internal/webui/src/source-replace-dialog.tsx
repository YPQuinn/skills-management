import { ToneBadge } from '@/components/ui/badge'
import { ToneButton } from '@/components/ui/button'
import { ToneCallout } from '@/components/ui/callout'
import { ToneDialog } from '@/components/ui/dialog'
import type { ImportItemResult } from './skill-api'
import { useLocale } from './locale-context'

interface SourceReplaceDialogProps {
  pendingConflict: ImportItemResult | null
  replacePending: boolean
  replaceError: unknown | null
  onConfirm: () => void
  onDecline: () => void
}

export function SourceReplaceDialog({
  pendingConflict,
  replacePending,
  replaceError,
  onConfirm,
  onDecline,
}: SourceReplaceDialogProps) {
  const { t, getErrorMessage } = useLocale()
  const impact = pendingConflict?.impact
  const groups = impact?.groups ?? []
  const targets = impact?.targets ?? []

  return (
    <ToneDialog
      role="alertdialog"
      open={pendingConflict !== null}
      title={t('replaceDialogTitle')}
      description={t('replaceDialogDesc', {
        name: pendingConflict?.replaces?.name || pendingConflict?.replaces?.slug || '',
        slug: pendingConflict?.replaces?.slug || '',
        dir: pendingConflict?.relative_dir || '',
      })}
      closeDisabled={replacePending}
      onClose={onDecline}
      footer={
        <>
          <ToneButton variant="secondary" size="sm" disabled={replacePending} onClick={onDecline}>
            {t('btnCancel')}
          </ToneButton>
          <ToneButton variant="destructive" size="sm" loading={replacePending} onClick={onConfirm}>
            {replacePending ? t('btnReplacing') : t('btnReplaceSkill')}
          </ToneButton>
        </>
      }
    >
      <div className="space-y-4">
        {impact && (
          <div className="space-y-2 rounded-[var(--tone-radius-md)] bg-[var(--tone-bg-subtle)] p-3 text-[length:var(--tone-text-caption)]">
            <p className="font-semibold text-[var(--tone-ink)]">{t('replaceImpactTitle')}</p>
            {groups.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[var(--tone-ink-muted)]">{t('navGroups')}:</span>
                {groups.map((g) => (
                  <ToneBadge key={g.id}>{g.name}</ToneBadge>
                ))}
              </div>
            )}
            {targets.length > 0 && (
              <div className="space-y-1">
                <span className="block text-[var(--tone-ink-muted)]">{t('navTargets')}:</span>
                <ul className="space-y-1">
                  {targets.map((tgt) => (
                    <li key={tgt.id} className="flex flex-wrap items-center gap-1.5">
                      <span className="font-medium text-[var(--tone-ink)]">{tgt.name}</span>
                      {tgt.direct && <ToneBadge>{t('reasonDirectTag')}</ToneBadge>}
                      {tgt.groups?.map((g) => (
                        <ToneBadge key={g.id}>{t('reasonViaGroupTag', { group: g.name })}</ToneBadge>
                      ))}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {replaceError !== null && (
          <ToneCallout tone="destructive" title={t('alertReplaceFailed')}>
            {getErrorMessage(replaceError, 'errImportingSkillsFailed')}
          </ToneCallout>
        )}
      </div>
    </ToneDialog>
  )
}
