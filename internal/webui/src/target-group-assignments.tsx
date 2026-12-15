// The Group Assignments of a Target, one dismissible chip each. Dismissing a
// chip asks first, then removes only that Group Assignment.
import { useState } from 'react'
import { Button } from '@appica/ui-react/button'
import { Chip } from '@appica/ui-react/chip'
import { Spinner } from '@appica/ui-react/spinner'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
} from '@appica/ui-react/alert-dialog'
import { Folder } from '@appica/icons-react'
import type { Assignment } from './target-api'
import { useLocale } from './locale-context'

export function TargetGroupAssignments({
  groups,
  disabled,
  onRemove,
}: {
  groups: Assignment[]
  disabled: boolean
  onRemove: (assignmentId: number) => Promise<unknown>
}) {
  const { t } = useLocale()
  const [removing, setRemoving] = useState<Assignment | null>(null)
  const [pending, setPending] = useState(false)
  if (groups.length === 0) return null

  const name = removing?.group?.name ?? ''
  const confirm = async () => {
    if (!removing) return
    setPending(true)
    try {
      await onRemove(removing.id)
    } finally {
      setPending(false)
      setRemoving(null)
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={t('ariaGroupAssignments')}>
      {groups.map((assignment) => (
        <Chip
          key={assignment.id}
          size="sm"
          variant="outline"
          dismissible
          open
          onOpenChange={(open) => !open && setRemoving(assignment)}
          closeLabel={t('ariaRemoveGroupAssignment', { name: assignment.group?.name ?? '' })}
          disabled={disabled}
        >
          <Folder data-icon="start" />
          {assignment.group?.name}
        </Chip>
      ))}
      <AlertDialog open={removing !== null} onOpenChange={(open) => !open && !pending && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('removeGroupAssignmentTitle', { name })}</AlertDialogTitle>
            <AlertDialogDescription>{t('removeGroupAssignmentDesc', { name })}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button variant="soft" disabled={pending} onClick={() => setRemoving(null)}>
              {t('btnCancel')}
            </Button>
            <Button variant="destructive" disabled={pending} focusableWhenDisabled onClick={confirm}>
              {pending && <Spinner data-icon="start" currentColor className="text-[1.2em]" />}
              {t('btnRemove')}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
