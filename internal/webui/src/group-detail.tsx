import { useCallback, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Alert, AlertTitle, AlertDescription } from '@appica/ui-react/alert'
import { Folder } from '@appica/icons-react'
import { fetchGroup, addGroupMembers, removeGroupMember, type GroupView } from './group-api'
import { fetchSkills } from './skill-api'
import { fetchTargetAdapters } from './target-api'
import type { DictionaryKey } from './locale-dictionary'
import { GroupMembersSection } from './group-members-section'
import { GroupAssignedTargetsSection } from './group-assigned-targets-section'
import { GroupDeleteAction } from './group-delete-action'
import { useLocale } from './locale-context'
import { useResource } from './use-resource'
import { BackLink } from './back-link'
import { DetailLoadError, PageSkeleton } from './page-parts'

function loadGroupPage(nameOrId: string, signal: AbortSignal) {
  return Promise.all([
    fetchGroup(nameOrId, signal),
    fetchSkills(signal).catch(() => []),
    fetchTargetAdapters().catch(() => []),
  ]).then(([group, skills, adapters]) => ({ group, skills, adapters }))
}

// A failed member change names the change that failed; the page itself is
// still loaded, so it must not read as a load failure.
interface ActionError {
  error: unknown
  title: DictionaryKey
}

export function GroupDetailPage() {
  const { name: rawName = '' } = useParams()
  const { t, formatTime, getErrorMessage } = useLocale()
  const loadPage = useCallback((signal: AbortSignal) => loadGroupPage(rawName, signal), [rawName])
  const { data, setData, error } = useResource(loadPage)
  const [actionError, setActionError] = useState<ActionError | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const group = data?.group ?? null

  const mutate = async (title: DictionaryKey, op: (groupId: number) => Promise<GroupView>) => {
    if (!group) return
    setSubmitting(true)
    setActionError(null)
    try {
      const next = await op(group.id)
      setData((page) => page && { ...page, group: next })
    } catch (err: unknown) {
      setActionError({ error: err, title })
    } finally {
      setSubmitting(false)
    }
  }

  const back = <BackLink to="/groups" label={t('linkAllGroups')} />

  if (error !== null && data === null) {
    return <DetailLoadError error={error} back={back} notFoundKey="errGroupNotFound" failedKey="alertCouldNotLoadGroup" />
  }
  if (data === null || group === null) {
    return <PageSkeleton label={t('ariaLoadingGroup')} />
  }

  return (
    <div className="space-y-6">
      <div>
        {back}
        <div className="mt-2 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <Folder className="size-7 text-foreground-muted" />
            <h1 className="text-2xl font-bold">{group.name}</h1>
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
          <AlertTitle>{t(actionError.title)}</AlertTitle>
          <AlertDescription>{getErrorMessage(actionError.error, actionError.title)}</AlertDescription>
        </Alert>
      )}

      <GroupMembersSection
        members={group.members}
        skills={data.skills}
        submitting={submitting}
        onAddMember={(skillIds) => void mutate('errAddingMemberFailed', (id) => addGroupMembers(id, skillIds))}
        onRemoveMember={(skillId) => void mutate('errRemovingMemberFailed', (id) => removeGroupMember(id, skillId))}
      />

      <GroupAssignedTargetsSection targets={group.targets} adapters={data.adapters} />
    </div>
  )
}
