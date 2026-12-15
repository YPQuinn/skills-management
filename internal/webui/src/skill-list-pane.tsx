import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { Unlink } from 'lucide-react'
import { ToneBadge } from '@/components/ui/badge'
import { ToneCallout } from '@/components/ui/callout'
import { ToneScrollArea } from '@/components/ui/scroll-area'
import { StatusLabel } from './status-label'
import type { Skill } from './skill-api'
import { SyncStatusBadge } from './sync-status'
import { SkillIdentity } from './skill-identity'
import { useLocale } from './locale-context'
import { EmptyState, PageSkeleton, SearchInput } from './page-parts'
import { resourcePath } from './api'

export function SkillListPane({ skills, error }: { skills: Skill[] | null; error: unknown | null }) {
  const { slug } = useParams()
  // Moving between Skills keeps the way back to the filtered Skills list.
  const { state } = useLocation()
  const { t, getErrorMessage } = useLocale()
  const [query, setQuery] = useState('')
  const needle = query.trim().toLowerCase()
  const visible = (skills ?? []).filter(
    (s) => !needle || s.name.toLowerCase().includes(needle) || s.slug.toLowerCase().includes(needle),
  )

  return (
    // A flat side column divided from the detail by one hairline, so the
    // detail's own sections never sit inside a second frame.
    <nav aria-label={t('ariaSkillList')} className="space-y-3 border-r border-[var(--tone-border)] pr-4">
      <h2 className="text-[length:var(--tone-text-caption)] font-semibold text-[var(--tone-ink)]">{t('skillsTitle')}</h2>

      {error !== null && (
        <ToneCallout tone="destructive" title={t('alertCouldNotLoadSkills')}>
          {getErrorMessage(error)}
        </ToneCallout>
      )}

      {skills === null ? (
        error === null && <PageSkeleton label={t('ariaLoadingSkills')} />
      ) : skills.length === 0 ? (
        <EmptyState title={t('emptySkillsIndexTitle')} action={{ to: '/sources', label: t('linkGoToSources') }} />
      ) : (
        <>
          <SearchInput value={query} onChange={setQuery} placeholder={t('phFilterSkillList')} label={t('ariaFilterSkillList')} />
          {visible.length === 0 ? (
            <EmptyState title={t('emptySkillsSearch')} />
          ) : (
            <ToneScrollArea viewportClassName="max-h-[calc(100dvh-18rem)]">
              <ul className="space-y-0.5">
                {visible.map((s) => {
                  const active = /^[+-]?\d+$/.test(slug ?? '') ? Number(slug) === s.id : s.slug === slug
                  return (
                    <li key={s.id} className="min-w-0">
                      <Link
                        to={resourcePath('/skills', s.id, s.slug)}
                        state={state}
                        aria-current={active ? 'page' : undefined}
                        className={`tone-focus block min-w-0 rounded-[var(--tone-radius-md)] px-2.5 py-2 text-[length:var(--tone-text-caption)] transition-colors duration-[var(--tone-dur-micro)] ${
                          active ? 'bg-[var(--tone-bg-selected)]' : 'hover:bg-[var(--tone-bg-hover)]'
                        }`}
                      >
                        <span className="flex items-center justify-between gap-2">
                          <SkillIdentity name={s.name} slug={s.slug} />
                          {s.binding ? (
                            <ToneBadge tone="neutral" size="sm" className="shrink-0">
                              {s.binding.source_name}
                            </ToneBadge>
                          ) : (
                            <StatusLabel icon={Unlink} tone="muted">
                              {t('badgeUnbound')}
                            </StatusLabel>
                          )}
                        </span>
                        <span className="mt-1 flex justify-end">
                          <SyncStatusBadge status={s.sync_status} />
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </ToneScrollArea>
          )}
        </>
      )}
    </nav>
  )
}
