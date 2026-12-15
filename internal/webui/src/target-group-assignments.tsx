// The Group Assignments of a Target, one removable chip each. Removing a chip
// asks first, then removes only that Group Assignment.
import { useState } from 'react'
import { Folder, X } from 'lucide-react'
import { ToneButton } from '@/components/ui/button'
import { ToneConfirmDialog } from '@/components/ui/confirm-dialog'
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
        <span
          key={assignment.id}
          className="inline-flex h-7 items-center gap-1.5 rounded-[var(--tone-radius-pill)] border border-[var(--tone-border)] bg-[var(--tone-bg-subtle)] ps-2.5 pe-0.5 text-[length:var(--tone-text-sm)] text-[var(--tone-ink-secondary)]"
        >
          <Folder size={13} strokeWidth={1.5} className="shrink-0 text-[var(--tone-ink-muted)]" aria-hidden />
          {assignment.group?.name}
          <ToneButton
            variant="ghost"
            size="icon-sm"
            className="size-6 rounded-[var(--tone-radius-pill)]"
            disabled={disabled}
            aria-label={t('ariaRemoveGroupAssignment', { name: assignment.group?.name ?? '' })}
            onClick={() => setRemoving(assignment)}
          >
            <X strokeWidth={1.5} aria-hidden />
          </ToneButton>
        </span>
      ))}
      <ToneConfirmDialog
        open={removing !== null}
        onClose={() => !pending && setRemoving(null)}
        onConfirm={confirm}
        title={t('removeGroupAssignmentTitle', { name })}
        message={t('removeGroupAssignmentDesc', { name })}
        confirmLabel={t('btnRemove')}
        cancelLabel={t('btnCancel')}
        destructive
        loading={pending}
      />
    </div>
  )
}
