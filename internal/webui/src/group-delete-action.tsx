import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import { ToneButton } from '@/components/ui/button'
import { deleteGroup, fetchGroupDeletion, namesList, type GroupDeletePreview } from './cleanup-api'
import { ResourceDeleteDialog } from './resource-delete-dialog'
import { useLocale } from './locale-context'
import { isAbortError } from './api'
import { useAbortSlot } from './use-abort-slot'

export function GroupDeleteAction({ groupId, name }: { groupId: number; name: string }) {
  const { t } = useLocale()
  const navigate = useNavigate()
  const request = useAbortSlot()
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<unknown | null>(null)
  const [preview, setPreview] = useState<GroupDeletePreview | null>(null)
  const [loading, setLoading] = useState(false)

  return (
    <>
      <ToneButton
        variant="secondary"
        size="sm"
        className="text-[var(--tone-danger-ink)]"
        onClick={() => {
          setError(null)
          setPreview(null)
          setOpen(true)
          setLoading(true)
          fetchGroupDeletion(groupId, request.start())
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
        title={t('deleteGroupTitle', { name })}
        description={t('deleteGroupDesc')}
        details={
          preview?.targets.length ? [t('deleteGroupAssigned', { names: namesList(preview.targets) })] : []
        }
        loading={loading}
        ready={preview !== null}
        pending={pending}
        error={error}
        onClose={() => {
          request.abort()
          setOpen(false)
        }}
        onConfirm={async () => {
          if (!preview) return
          setPending(true)
          setError(null)
          try {
            await deleteGroup(groupId, preview.assigned, request.start())
            navigate('/groups')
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
