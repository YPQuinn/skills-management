import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import { ToneButton } from '@/components/ui/button'
import { deleteTarget, fetchTargetDeletion, namesList, type TargetDeletePreview } from './cleanup-api'
import { ResourceDeleteDialog } from './resource-delete-dialog'
import { useLocale } from './locale-context'
import { isAbortError } from './api'
import { useAbortSlot } from './use-abort-slot'

export function TargetDeleteAction({ targetId, name }: { targetId: number; name: string }) {
  const { t } = useLocale()
  const navigate = useNavigate()
  const request = useAbortSlot()
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<unknown | null>(null)
  const [preview, setPreview] = useState<TargetDeletePreview | null>(null)
  const [loading, setLoading] = useState(false)
  const [warning, setWarning] = useState('')

  const assignmentNames = (preview?.assignments || [])
    .map((a) => a.skill?.name || a.group?.name || '')
    .filter(Boolean)

  return (
    <>
      <ToneButton
        variant="secondary"
        size="sm"
        className="text-[var(--tone-danger-ink)]"
        onClick={() => {
          setError(null)
          setPreview(null)
          setWarning('')
          setOpen(true)
          setLoading(true)
          fetchTargetDeletion(targetId, request.start())
            .then(setPreview)
            .catch((err: unknown) => !isAbortError(err) && setError(err))
            .finally(() => setLoading(false))
        }}
      >
        <Trash2 strokeWidth={1.5} aria-hidden />
        {t('btnDelete')}
      </ToneButton>
      <ResourceDeleteDialog
        open={open}
        title={t('deleteTargetTitle', { name })}
        description={t('deleteTargetDesc')}
        details={[
          assignmentNames.length ? t('deleteTargetAssignments', { names: namesList(assignmentNames.map((n) => ({ name: n }))) }) : '',
          preview?.links.length
            ? t('deleteTargetLinks', { names: preview.links.map((l) => l.slug).join(', ') })
            : '',
        ].filter(Boolean)}
        loading={loading}
        ready={preview !== null}
        pending={pending}
        error={error}
        warning={warning}
        onClose={() => {
          request.abort()
          setOpen(false)
          if (warning) navigate('/targets')
        }}
        onConfirm={async () => {
          if (!preview) return
          setPending(true)
          setError(null)
          try {
            const res = await deleteTarget(targetId, request.start())
            const lost = (res.links || []).filter((l) => l.result === 'ownership_lost')
            if (lost.length > 0) {
              setWarning(t('ownershipLostWarning', { names: lost.map((l) => l.slug).join(', ') }))
              return
            }
            navigate('/targets')
          } catch (err: unknown) {
            if (!isAbortError(err)) setError(err)
          } finally {
            setPending(false)
          }
        }}
      />
    </>
  )
}
