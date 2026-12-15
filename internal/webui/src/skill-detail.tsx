// The Skill detail page: header plus the Overview / Synchronization tabs.
// The active tab lives in the ?tab= query parameter so views are
// deep-linkable and follow browser back/forward.
import { useCallback } from 'react'
import { useLocation, useParams, useSearchParams } from 'react-router-dom'
import { Link2, Unlink } from 'lucide-react'
import { ToneTabPanel, ToneTabs } from '@/components/ui/tabs'
import { TonePageHeader } from '@/components/tone/page-header'
import { StatusLabel } from './status-label'
import { fetchSkill } from './skill-api'
import type { Skill } from './skill-api'
import { SkillContentTab } from './skill-content-tab'
import { SkillSyncTab } from './skill-sync-tab'
import { SkillCleanupActions } from './skill-cleanup-actions'
import { useLocale } from './locale-context'
import { useResource } from './use-resource'
import { BackLink } from './back-link'
import { DetailLoadError, PageSkeleton } from './page-parts'

type SkillTab = 'overview' | 'synchronization'

export function SkillDetailPage({ onSkillChange }: { onSkillChange?: (skill: Skill) => void }) {
  const { slug = '' } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const { state } = useLocation()
  const { t } = useLocale()
  const loadSkill = useCallback((signal: AbortSignal) => fetchSkill(slug, signal), [slug])
  const { data: skill, setData, error } = useResource(loadSkill)

  const tab: SkillTab = searchParams.get('tab') === 'synchronization' ? 'synchronization' : 'overview'

  const updateSkill = (next: Skill) => {
    setData(next)
    onSkillChange?.(next)
  }

  const handleTabChange = (value: SkillTab) => {
    setSearchParams(value === 'overview' ? {} : { tab: value }, { replace: false, state })
  }

  const back = <BackLink to="/skills" label={t('linkAllSkills')} />

  if (error && !skill) {
    return <DetailLoadError error={error} back={back} notFoundKey="errSkillNotFound" failedKey="alertCouldNotLoadSkill" />
  }

  if (!skill) {
    return <PageSkeleton label={t('ariaLoadingSkill')} />
  }

  return (
    <div className="min-w-0 space-y-6">
      <TonePageHeader
        breadcrumb={back}
        title={skill.name}
        meta={
          <>
            <span className="font-mono">{skill.slug}</span>
            <StatusLabel icon={skill.binding ? Link2 : Unlink} tone="muted" size="md">
              {t(skill.binding ? 'badgeBound' : 'badgeUnbound')}
            </StatusLabel>
          </>
        }
        actions={<SkillCleanupActions skill={skill} onSkillUpdated={updateSkill} />}
      />

      <ToneTabs<SkillTab>
        items={[
          { value: 'overview', label: t('tabOverview') },
          { value: 'synchronization', label: t('tabSynchronization') },
        ]}
        value={tab}
        onChange={handleTabChange}
        ariaLabel={skill.name}
        rootClassName="gap-5"
      >
        <ToneTabPanel value="overview">
          <SkillContentTab skill={skill} onSkillUpdated={updateSkill} />
        </ToneTabPanel>
        <ToneTabPanel value="synchronization">
          <SkillSyncTab skill={skill} onSkillUpdated={updateSkill} />
        </ToneTabPanel>
      </ToneTabs>
    </div>
  )
}
