// The Skill detail page: header plus the Overview / Synchronization tabs.
// The active tab lives in the ?tab= query parameter so views are
// deep-linkable and follow browser back/forward.
import { useCallback } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { Alert, AlertTitle, AlertDescription } from '@appica/ui-react/alert'
import { Spinner } from '@appica/ui-react/spinner'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@appica/ui-react/tabs'
import { ArrowLeft, Link as LinkIcon, Unlink } from '@appica/icons-react'
import { StatusLabel } from './status-label'
import { fetchSkill } from './skill-api'
import type { Skill } from './skill-api'
import { SkillContentTab } from './skill-content-tab'
import { SkillSyncTab } from './skill-sync-tab'
import { SkillCleanupActions } from './skill-cleanup-actions'
import { useLocale } from './locale-context'
import { useResource } from './use-resource'

export function SkillDetailPage({ onSkillChange }: { onSkillChange?: (skill: Skill) => void }) {
  const { slug = '' } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const { t, getErrorMessage } = useLocale()
  const loadSkill = useCallback((signal: AbortSignal) => fetchSkill(slug, signal), [slug])
  const { data: skill, setData, error } = useResource(loadSkill)

  const tab = searchParams.get('tab') === 'synchronization' ? 'synchronization' : 'overview'

  const updateSkill = (next: Skill) => {
    setData(next)
    onSkillChange?.(next)
  }

  const handleTabChange = (value: string) => {
    setSearchParams(value === 'overview' ? {} : { tab: value }, { replace: false })
  }

  if (error && !skill) {
    return (
      <Alert variant="error">
        <AlertTitle>{t('alertCouldNotLoadSkill')}</AlertTitle>
        <AlertDescription>{getErrorMessage(error, 'errSkillNotFound')}</AlertDescription>
      </Alert>
    )
  }

  if (!skill) {
    return <Spinner className="text-3xl text-foreground-muted" aria-label={t('ariaLoadingSkill')} />
  }

  return (
    <div className="space-y-6">
      <div>
        <Link
          to="/skills"
          className="inline-flex items-center gap-1 text-sm text-foreground-muted underline decoration-border underline-offset-2 hover:decoration-foreground"
        >
          <ArrowLeft className="size-4" />
          {t('linkAllSkills')}
        </Link>
        <div className="flex items-start justify-between gap-4 mt-2">
          <div>
            <h1 className="text-2xl font-bold">{skill.name}</h1>
            <p className="font-mono text-sm text-foreground-muted">{skill.slug}</p>
          </div>
          <div className="flex flex-col items-end gap-2">
            {skill.binding ? (
              <StatusLabel icon={LinkIcon} tone="muted" size="md">
                {t('badgeBound')}
              </StatusLabel>
            ) : (
              <StatusLabel icon={Unlink} tone="muted" size="md">
                {t('badgeUnbound')}
              </StatusLabel>
            )}
            <SkillCleanupActions skill={skill} onSkillUpdated={updateSkill} />
          </div>
        </div>
      </div>

      <Tabs value={tab} onValueChange={handleTabChange} variant="line">
        <TabsList>
          <TabsTrigger value="overview">{t('tabOverview')}</TabsTrigger>
          <TabsTrigger value="synchronization">{t('tabSynchronization')}</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="pt-4">
          <SkillContentTab skill={skill} onSkillUpdated={updateSkill} />
        </TabsContent>

        <TabsContent value="synchronization" className="pt-4">
          <SkillSyncTab skill={skill} onSkillUpdated={updateSkill} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
