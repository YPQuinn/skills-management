import { useId, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Pencil } from 'lucide-react'
import { ToneButton } from '@/components/ui/button'
import { ToneCallout } from '@/components/ui/callout'
import { ToneDialog } from '@/components/ui/dialog'
import { ToneField } from '@/components/ui/field'
import { ToneInput } from '@/components/ui/input'
import { renameSource } from './source-api'
import { useLocale } from './locale-context'
import { useNotifySuccess } from './notify-success'
import { resourcePath } from './api'

export function SourceRenameAction({ sourceId, name }: { sourceId: number; name: string }) {
  const { t, getErrorMessage } = useLocale()
  const navigate = useNavigate()
  const notifySuccess = useNotifySuccess()
  const formId = useId()
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(name)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<unknown | null>(null)

  const trimmed = draft.trim()
  const canSubmit = trimmed !== '' && trimmed !== name && !pending

  const openDialog = () => {
    setDraft(name)
    setError(null)
    setOpen(true)
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!canSubmit) return
    setPending(true)
    setError(null)
    try {
      const renamed = await renameSource(sourceId, trimmed)
      notifySuccess(t('toastRenamed'))
      setOpen(false)
      navigate(resourcePath('/sources', renamed.id, renamed.name))
    } catch (err: unknown) {
      setError(err)
    } finally {
      setPending(false)
    }
  }

  return (
    <>
      <ToneButton variant="secondary" size="sm" onClick={openDialog}>
        <Pencil strokeWidth={1.5} aria-hidden />
        {t('btnRename')}
      </ToneButton>
      <ToneDialog
        open={open}
        onOpenChange={setOpen}
        title={t('renameSourceTitle')}
        description={t('renameSourceDesc')}
        closeDisabled={pending}
        footer={
          <>
            <ToneButton variant="secondary" size="sm" disabled={pending} onClick={() => setOpen(false)}>
              {t('btnCancel')}
            </ToneButton>
            <ToneButton type="submit" form={formId} size="sm" disabled={!canSubmit} loading={pending}>
              {pending ? t('btnRenaming') : t('btnRename')}
            </ToneButton>
          </>
        }
      >
        <form id={formId} onSubmit={submit} className="space-y-4">
          {error !== null && (
            <ToneCallout tone="destructive" title={t('alertRenameFailed')}>
              {getErrorMessage(error, 'errRenamingSourceFailed')}
            </ToneCallout>
          )}
          <ToneField name="name" label={t('labelName')}>
            <ToneInput value={draft} onChange={(e) => setDraft(e.target.value)} autoFocus />
          </ToneField>
        </form>
      </ToneDialog>
    </>
  )
}
