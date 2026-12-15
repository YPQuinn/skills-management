// The synchronization action bar plus one dedicated alert dialog per
// consequential action. Each dialog names its own consequence, so no
// generic confirmation can ever stand in for Accept Source or Rollback.
import { ArrowDown, ArrowLeftRight, RefreshCw, Shield, Undo2 } from 'lucide-react'
import { ToneButton } from '@/components/ui/button'
import { ToneCallout } from '@/components/ui/callout'
import { ToneDialog } from '@/components/ui/dialog'
import type { Skill } from './skill-api'
import type { SyncActionName, SyncDialogName } from './sync-action-policy'
import { useLocale } from './locale-context'
import type { DictionaryKey } from './locale-dictionary'

interface DialogDef {
  action: SyncDialogName
  titleKey: DictionaryKey
  descKey: DictionaryKey
  confirmKey: DictionaryKey
  pendingKey: DictionaryKey
  errorKey: DictionaryKey
  confirmVariant: 'primary' | 'destructive'
}

const DIALOG_DEFS: DialogDef[] = [
  {
    action: 'keep_store',
    titleKey: 'keepStoreDialogTitle',
    descKey: 'keepStoreDialogDesc',
    confirmKey: 'btnKeepStore',
    pendingKey: 'btnKeepingStore',
    errorKey: 'errKeepStoreFailed',
    confirmVariant: 'primary',
  },
  {
    action: 'accept_source',
    titleKey: 'acceptSourceDialogTitle',
    descKey: 'acceptSourceDialogDesc',
    confirmKey: 'btnAcceptSource',
    pendingKey: 'btnAcceptingSource',
    errorKey: 'errAcceptSourceFailed',
    confirmVariant: 'destructive',
  },
  {
    action: 'rollback',
    titleKey: 'rollbackDialogTitle',
    descKey: 'rollbackDialogDesc',
    confirmKey: 'btnRollback',
    pendingKey: 'btnRollingBack',
    errorKey: 'errRollbackFailed',
    confirmVariant: 'primary',
  },
]

const ICON = { size: 14, strokeWidth: 1.5, 'aria-hidden': true } as const

interface SyncActionsProps {
  skill: Skill
  dialog: SyncDialogName | null
  busy: SyncActionName | null
  dialogError: unknown | null
  onOpenDialog: (action: SyncDialogName) => void
  onCloseDialog: () => void
  onConfirm: (action: SyncActionName) => void
}

export function SyncActions({
  skill,
  dialog,
  busy,
  dialogError,
  onOpenDialog,
  onCloseDialog,
  onConfirm,
}: SyncActionsProps) {
  const { t, getErrorMessage } = useLocale()
  const actions = skill.actions
  const disabled = busy !== null

  // Check is always safe and Sync is the one primary step. The conflict
  // resolutions open their own dialogs; only Accept Source, which replaces
  // Store content, carries the danger hue.
  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <ToneButton
          variant="secondary"
          size="sm"
          disabled={disabled}
          loading={busy === 'check'}
          onClick={() => onConfirm('check')}
        >
          <RefreshCw {...ICON} />
          {busy === 'check' ? t('btnCheckingSync') : t('btnCheckSync')}
        </ToneButton>
        {actions.includes('sync') && (
          <ToneButton size="sm" disabled={disabled} loading={busy === 'sync'} onClick={() => onConfirm('sync')}>
            <ArrowLeftRight {...ICON} />
            {busy === 'sync' ? t('btnSyncing') : t('btnSyncNow')}
          </ToneButton>
        )}
        {actions.includes('keep_store') && (
          <ToneButton variant="secondary" size="sm" disabled={disabled} onClick={() => onOpenDialog('keep_store')}>
            <Shield {...ICON} />
            {t('btnKeepStore')}
          </ToneButton>
        )}
        {actions.includes('accept_source') && (
          <ToneButton
            variant="secondary"
            size="sm"
            className="text-[var(--tone-danger-ink)]"
            disabled={disabled}
            onClick={() => onOpenDialog('accept_source')}
          >
            <ArrowDown {...ICON} />
            {t('btnAcceptSource')}
          </ToneButton>
        )}
        {actions.includes('rollback') && (
          <ToneButton variant="secondary" size="sm" disabled={disabled} onClick={() => onOpenDialog('rollback')}>
            <Undo2 {...ICON} />
            {t('btnRollback')}
          </ToneButton>
        )}
      </div>

      {DIALOG_DEFS.map((def) => {
        const open = dialog === def.action
        const pending = busy === def.action
        return (
          <ToneDialog
            key={def.action}
            role="alertdialog"
            open={open}
            title={t(def.titleKey)}
            description={t(def.descKey, { name: skill.name })}
            closeDisabled={pending}
            onClose={onCloseDialog}
            footer={
              <>
                <ToneButton variant="secondary" size="sm" disabled={pending} onClick={onCloseDialog}>
                  {t('btnCancel')}
                </ToneButton>
                <ToneButton
                  variant={def.confirmVariant}
                  size="sm"
                  loading={pending}
                  onClick={() => onConfirm(def.action)}
                >
                  {pending ? t(def.pendingKey) : t(def.confirmKey)}
                </ToneButton>
              </>
            }
          >
            {open && dialogError !== null && (
              <ToneCallout tone="destructive" title={t('alertSyncActionFailed')}>
                {getErrorMessage(dialogError, def.errorKey)}
              </ToneCallout>
            )}
          </ToneDialog>
        )
      })}
    </>
  )
}
