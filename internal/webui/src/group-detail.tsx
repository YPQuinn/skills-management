import { useCallback, useState } from 'react'
import { useParams } from 'react-router-dom'
import { ToneCallout } from '@/components/ui/callout'
import { TonePageHeader } from '@/components/tone/page-header'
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
      <TonePageHeader
        breadcrumb={back}
        title={group.name}
        meta={
          <>
            <span>{t('labelCreated')}: {formatTime(group.created_at)}</span>
            <span>{t('labelUpdated')}: {formatTime(group.updated_at)}</span>
          </>
        }
        actions={<GroupDeleteAction groupId={group.id} name={group.name} />}
      />

      {actionError !== null && (
        <ToneCallout tone="destructive" title={t(actionError.title)}>
          {getErrorMessage(actionError.error, actionError.title)}
        </ToneCallout>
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
