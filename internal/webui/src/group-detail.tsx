import { useCallback, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Alert, AlertTitle, AlertDescription } from '@appica/ui-react/alert'
import { Spinner } from '@appica/ui-react/spinner'
import { ChevronLeft, Folder } from '@appica/icons-react'
import { fetchGroup, addGroupMembers, removeGroupMember, type GroupView } from './group-api'
import { fetchSkills } from './skill-api'
import { fetchTargetAdapters } from './target-api'
import { GroupMembersSection } from './group-members-section'
import { GroupAssignedTargetsSection } from './group-assigned-targets-section'
import { GroupDeleteAction } from './group-delete-action'
import { useLocale } from './locale-context'
import { useResource } from './use-resource'

function loadGroupPage(nameOrId: string, signal: AbortSignal) {
  return Promise.all([
    fetchGroup(nameOrId, signal),
    fetchSkills(signal).catch(() => []),
    fetchTargetAdapters(signal).catch(() => []),
  ]).then(([group, skills, adapters]) => ({ group, skills, adapters }))
}

export function GroupDetailPage() {
  const { name: rawName = '' } = useParams()
  const { t, formatTime, getErrorMessage } = useLocale()
  const loadPage = useCallback((signal: AbortSignal) => loadGroupPage(rawName, signal), [rawName])
  const { data, setData, error, loading } = useResource(loadPage)
  const [actionError, setActionError] = useState<unknown | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const group = data?.group ?? null
  const setGroup = (next: GroupView) => setData((page) => page && { ...page, group: next })

  const handleAddMember = async (skillIds: number[]) => {
    if (!group || skillIds.length === 0) return
    setSubmitting(true)
    setActionError(null)
    try {
      const updated = await addGroupMembers(group.id, skillIds)
      setGroup(updated)
    } catch (err: unknown) {
      setActionError(err)
    } finally {
      setSubmitting(false)
    }
  }

  const handleRemoveMember = async (skillId: number) => {
    if (!group) return
    setSubmitting(true)
    setActionError(null)
    try {
      const updated = await removeGroupMember(group.id, skillId)
      setGroup(updated)
    } catch (err: unknown) {
      setActionError(err)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading && group === null) {
    return (
      <div className="flex justify-center py-12">
        <Spinner className="text-3xl text-foreground-muted" aria-label={t('ariaLoadingGroup')} />
      </div>
    )
  }

  if (error !== null || data === null || group === null) {
    return (
      <div className="space-y-4">
        <Link
          to="/groups"
          className="inline-flex items-center gap-1 text-sm font-medium text-foreground-muted hover:text-foreground"
        >
          <ChevronLeft className="size-4" />
          {t('linkAllGroups')}
        </Link>
        <h1 className="text-2xl font-bold">{t('groupsTitle')}</h1>
        <Alert variant="error">
          <AlertTitle>{t('alertCouldNotLoadGroup')}</AlertTitle>
          <AlertDescription>{getErrorMessage(error, 'errGroupNotFound')}</AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/groups"
          className="inline-flex items-center gap-1 text-sm font-medium text-foreground-muted hover:text-foreground mb-2"
        >
          <ChevronLeft className="size-4" />
          {t('linkAllGroups')}
        </Link>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <Folder className="size-7 text-foreground-muted" />
            <h1 className="text-2xl font-bold">{group.name || t('groupsTitle')}</h1>
          </div>
          <GroupDeleteAction groupId={group.id} name={group.name} />
        </div>
        <div className="flex flex-wrap gap-4 text-xs text-foreground-muted mt-2">
          <span>{t('labelCreated')}: {formatTime(group.created_at)}</span>
          <span>{t('labelUpdated')}: {formatTime(group.updated_at)}</span>
        </div>
      </div>

      {actionError !== null && (
        <Alert variant="error">
          <AlertTitle>{t('alertCouldNotLoadGroup')}</AlertTitle>
          <AlertDescription>{getErrorMessage(actionError, 'unknownError')}</AlertDescription>
        </Alert>
      )}

      <GroupMembersSection
        members={group.members}
        skills={data.skills}
        submitting={submitting}
        onAddMember={handleAddMember}
        onRemoveMember={handleRemoveMember}
      />

      <GroupAssignedTargetsSection targets={group.targets} adapters={data.adapters} />
    </div>
  )
}
