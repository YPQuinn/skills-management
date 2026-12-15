import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { Alert, AlertTitle, AlertDescription } from '@appica/ui-react/alert'
import { Badge } from '@appica/ui-react/badge'
import { ScrollArea } from '@appica/ui-react/scroll-area'
import { Unlink } from '@appica/icons-react'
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
    <nav aria-label={t('ariaSkillList')} className="space-y-3 rounded-xl border border-border bg-background p-4">
      <h2 className="text-sm font-semibold text-foreground-strong">{t('skillsTitle')}</h2>

      {error !== null && (
        <Alert variant="error">
          <AlertTitle>{t('alertCouldNotLoadSkills')}</AlertTitle>
          <AlertDescription>{getErrorMessage(error)}</AlertDescription>
        </Alert>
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
            <ScrollArea className="max-h-[calc(100dvh-18rem)]" scrollbarVisibility="auto">
              <ul className="space-y-1">
                {visible.map((s) => {
                  const active = /^[+-]?\d+$/.test(slug ?? '') ? Number(slug) === s.id : s.slug === slug
                  return (
                    <li key={s.id} className="min-w-0">
                      <Link
                        to={resourcePath('/skills', s.id, s.slug)}
                        state={state}
                        aria-current={active ? 'page' : undefined}
                        className={`block min-w-0 rounded-lg px-3 py-2 hover:bg-foreground/5 ${
                          active ? 'bg-foreground/10' : ''
                        }`}
                      >
                        <span className="flex items-center justify-between gap-2">
                          <SkillIdentity name={s.name} slug={s.slug} />
                          {s.binding ? (
                            <Badge variant="soft" className="shrink-0 text-xs">
                              {s.binding.source_name}
                            </Badge>
                          ) : (
                            <StatusLabel icon={Unlink} tone="muted">
                              {t('badgeUnbound')}
                            </StatusLabel>
                          )}
                        </span>
                        <span className="mt-0.5 flex justify-end">
                          <SyncStatusBadge status={s.sync_status} />
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ul>
            </ScrollArea>
          )}
        </>
      )}
    </nav>
  )
}
