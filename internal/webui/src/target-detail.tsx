import { useCallback, useState } from 'react'
import { useParams } from 'react-router-dom'
import { ToneBadge } from '@/components/ui/badge'
import { TonePageHeader } from '@/components/tone/page-header'
import { fetchTarget, fetchTargetAdapters, createAssignments, deleteAssignments, type TargetView } from './target-api'
import { adapterLabel, scopeLabel } from './target-labels'
import { fetchSkills } from './skill-api'
import { fetchGroups } from './group-api'
import { TargetSkillsSection } from './target-skills-section'
import { TargetDeleteAction } from './target-delete-action'
import { AgentLogo } from './agent-logo'
import { useLocale } from './locale-context'
import { useResource } from './use-resource'
import { BackLink } from './back-link'
import { DetailLoadError, PageSkeleton } from './page-parts'

const FACT = 'text-[var(--tone-ink)]'

function loadTargetPage(nameOrId: string, signal: AbortSignal) {
  return Promise.all([
    fetchTarget(nameOrId, signal),
    fetchSkills(signal).catch(() => []),
    fetchGroups(signal).catch(() => []),
    fetchTargetAdapters().catch(() => []),
  ]).then(([target, skills, groups, adapters]) => ({ target, skills, groups, adapters }))
}

export function TargetDetailPage() {
  const { name: rawName = '' } = useParams()
  const { t, formatTime } = useLocale()
  const loadPage = useCallback((signal: AbortSignal) => loadTargetPage(rawName, signal), [rawName])
  const { data, setData, error } = useResource(loadPage)
  const [submitting, setSubmitting] = useState(false)
  const target = data?.target ?? null

  // Both handlers rethrow so the Skills section reports the failure in place.
  const mutate = async (op: (targetId: number) => Promise<TargetView>) => {
    if (!target) return []
    setSubmitting(true)
    try {
      const next = await op(target.id)
      setData((page) => page && { ...page, target: next })
      return next.desired_skills || []
    } finally {
      setSubmitting(false)
    }
  }
  const handleAddAssignment = (kind: 'skill' | 'group', ids: number[]) =>
    mutate((id) => createAssignments(id, kind === 'skill' ? { kind, skill_ids: ids } : { kind, group_ids: ids }))
  const handleRemoveAssignments = async (assignmentIds: number[]) => {
    await mutate((id) => deleteAssignments(id, assignmentIds))
  }

  const back = <BackLink to="/targets" label={t('linkAllTargets')} />

  if (error !== null && data === null) {
    return <DetailLoadError error={error} back={back} notFoundKey="errTargetNotFound" failedKey="alertCouldNotLoadTarget" />
  }
  if (data === null || target === null) {
    return <PageSkeleton label={t('ariaLoadingTarget')} />
  }

  const directSkills = target.direct_skills || []
  const groupAssignments = target.groups || []
  const desiredSkills = target.desired_skills || []

  const directSkillIds = new Set(directSkills.map((a) => a.skill?.id).filter((id): id is number => id !== undefined))
  const assignedGroupIds = new Set(groupAssignments.map((a) => a.group?.id).filter((id): id is number => id !== undefined))

  const availableSkills = data.skills.filter((s) => !directSkillIds.has(s.id))
  const availableGroups = data.groups.filter((g) => !assignedGroupIds.has(g.id))

  return (
    <div className="space-y-6">
      <TonePageHeader
        breadcrumb={back}
        title={target.name}
        status={
          <ToneBadge icon={<AgentLogo adapterKey={target.adapter} className="size-3.5" />}>
            {adapterLabel(target.adapter, data.adapters, t)}
          </ToneBadge>
        }
        meta={
          <>
            <span>{t('colScope')}: <span className={FACT}>{scopeLabel(target.scope, t)}</span></span>
            <span>{t('colPath')}: <span className={`${FACT} font-mono`}>{target.path}</span></span>
            {target.project_root && (
              <span>{t('labelProjectRootFact')}: <span className={`${FACT} font-mono`}>{target.project_root}</span></span>
            )}
            {target.compatible_adapters?.length ? (
              <span>
                {t('labelCompatibleAdapters')}:{' '}
                <span className={FACT}>{target.compatible_adapters.map((key) => adapterLabel(key, data.adapters, t)).join(', ')}</span>
              </span>
            ) : null}
            <span>{t('labelCreated')}: {formatTime(target.created_at)}</span>
          </>
        }
        actions={<TargetDeleteAction targetId={target.id} name={target.name} />}
      />

      <TargetSkillsSection
        key={target.id}
        targetId={target.id}
        desiredSkills={desiredSkills}
        groupAssignments={groupAssignments}
        availableSkills={availableSkills}
        availableGroups={availableGroups}
        initialStatus={target.distribution ?? null}
        submitting={submitting}
        onAddAssignment={handleAddAssignment}
        onRemoveAssignments={handleRemoveAssignments}
      />
    </div>
  )
}
