import { ToneButton } from '@/components/ui/button'
import { ToneCallout } from '@/components/ui/callout'
import { ToneDialog } from '@/components/ui/dialog'
import { ToneSpinner } from '@/components/ui/spinner'
import { useLocale } from './locale-context'

interface ResourceDeleteDialogProps {
  open: boolean
  title: string
  description: string
  details: string[]
  loading: boolean
  ready: boolean
  pending: boolean
  error: unknown | null
  warning?: string
  onConfirm: () => void
  onClose: () => void
}

export function ResourceDeleteDialog({
  open,
  title,
  description,
  details,
  loading,
  ready,
  pending,
  error,
  warning,
  onConfirm,
  onClose,
}: ResourceDeleteDialogProps) {
  const { t, getErrorMessage } = useLocale()
  const canConfirm = ready && !loading && !pending && !warning
  return (
    <ToneDialog
      role="alertdialog"
      open={open}
      title={title}
      description={description}
      // A delete in flight cannot be dismissed; a warning result stays until the reader closes it.
      closeDisabled={pending}
      onClose={onClose}
      footer={
        <>
          <ToneButton variant="secondary" size="sm" disabled={pending} onClick={onClose}>
            {warning ? t('btnClose') : t('btnCancel')}
          </ToneButton>
          {!warning && (
            <ToneButton variant="destructive" size="sm" disabled={!canConfirm} loading={pending} onClick={onConfirm}>
              {pending ? t('btnDeleting') : t('btnDelete')}
            </ToneButton>
          )}
        </>
      }
    >
      <div className="space-y-3">
        {loading && <ToneSpinner size="sm" label={t('previewLoading')} />}
        {details.length > 0 && (
          <ul className="space-y-1 text-[length:var(--tone-text-caption)] text-[var(--tone-ink-secondary)]">
            {details.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        )}
        {warning && (
          <ToneCallout tone="warning" title={t('alertOwnershipLost')}>
            {warning}
          </ToneCallout>
        )}
        {error !== null && (
          <ToneCallout tone="destructive" title={t('alertCleanupFailed')}>
            {getErrorMessage(error, 'errCleanupFailed')}
          </ToneCallout>
        )}
      </div>
    </ToneDialog>
  )
}
