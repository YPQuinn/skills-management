import { useCallback, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Alert, AlertTitle, AlertDescription } from '@appica/ui-react/alert'
import { Badge } from '@appica/ui-react/badge'
import { Spinner } from '@appica/ui-react/spinner'
import { ChevronLeft, Target } from '@appica/icons-react'
import { fetchTarget, fetchTargetAdapters, createAssignments, deleteAssignments, type TargetView } from './target-api'
import { adapterLabel, scopeLabel } from './target-labels'
import { fetchSkills } from './skill-api'
import { fetchGroups } from './group-api'
import { TargetSkillsSection } from './target-skills-section'
import { TargetDeleteAction } from './target-delete-action'
import { useLocale } from './locale-context'
import { useResource } from './use-resource'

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
  const { t, formatTime, getErrorMessage } = useLocale()
  const loadPage = useCallback((signal: AbortSignal) => loadTargetPage(rawName, signal), [rawName])
  const { data, setData, error, loading } = useResource(loadPage)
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

  if (loading && target === null) {
    return (
      <div className="flex justify-center py-12">
        <Spinner className="text-3xl text-foreground-muted" aria-label={t('ariaLoadingTarget')} />
      </div>
    )
  }

  if (error !== null || data === null || target === null) {
    return (
      <div className="space-y-4">
        <Link
          to="/targets"
          className="inline-flex items-center gap-1 text-sm font-medium text-foreground-muted hover:text-foreground"
        >
          <ChevronLeft className="size-4" />
          {t('linkAllTargets')}
        </Link>
        <h1 className="text-2xl font-bold">{t('targetsTitle')}</h1>
        <Alert variant="error">
          <AlertTitle>{t('alertCouldNotLoadTarget')}</AlertTitle>
          <AlertDescription>{getErrorMessage(error, 'errTargetNotFound')}</AlertDescription>
        </Alert>
      </div>
    )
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
      <div>
        <Link
          to="/targets"
          className="inline-flex items-center gap-1 text-sm font-medium text-foreground-muted hover:text-foreground mb-2"
        >
          <ChevronLeft className="size-4" />
          {t('linkAllTargets')}
        </Link>
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <Target className="size-7 text-foreground-muted" />
            <h1 className="text-2xl font-bold">{target.name || t('targetsTitle')}</h1>
            <Badge variant="soft">{adapterLabel(target.adapter, data.adapters, t)}</Badge>
          </div>
          <TargetDeleteAction targetId={target.id} name={target.name} />
        </div>
        <div className="flex flex-wrap gap-4 text-xs text-foreground-muted mt-2">
          <span>{t('colScope')}: <strong className="text-foreground">{scopeLabel(target.scope, t)}</strong></span>
          <span>{t('colPath')}: <strong className="text-foreground font-mono">{target.path}</strong></span>
          {target.project_root && (
            <span>{t('labelProjectRootFact')}: <strong className="text-foreground font-mono">{target.project_root}</strong></span>
          )}
          {target.compatible_adapters?.length ? (
            <span>
              {t('labelCompatibleAdapters')}:{' '}
              <strong className="text-foreground">{target.compatible_adapters.map((key) => adapterLabel(key, data.adapters, t)).join(', ')}</strong>
            </span>
          ) : null}
          <span>{t('labelCreated')}: {formatTime(target.created_at)}</span>
        </div>
      </div>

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
