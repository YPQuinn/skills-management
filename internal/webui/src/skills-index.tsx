import { useMemo } from 'react'
import { Alert, AlertTitle, AlertDescription } from '@appica/ui-react/alert'
import { fetchSkills, type Skill } from './skill-api'
import { paginate } from './pagination-items'
import { ListPagination } from './list-pagination'
import { useResource } from './use-resource'
import { useListParams } from './use-list-params'
import { SyncFilterChips } from './sync-filter-chips'
import { SYNC_FILTERS, skillMatchesSyncFilter, type SyncFilter } from './sync-filter'
import { useLocale } from './locale-context'
import { SkillsIndexTable } from './skills-index-table'
import { EmptyState, ListPageHeader, PageSkeleton, SearchInput } from './page-parts'

function matchesQuery(skill: Skill, needle: string): boolean {
  return [skill.name, skill.slug, skill.description, skill.binding?.source_name ?? ''].some((field) =>
    field.toLowerCase().includes(needle),
  )
}

export function SkillsIndex() {
  const { t, getErrorMessage } = useLocale()
  const { data: skills, error, loading } = useResource(fetchSkills)
  const { params, query, page, update, setQuery, setPage } = useListParams()
  const rawFilter = params.get('sync') as SyncFilter | null
  const syncFilter: SyncFilter = rawFilter && SYNC_FILTERS.includes(rawFilter) ? rawFilter : 'all'

  const needle = query.trim().toLowerCase()
  const filteredSkills = useMemo(
    () => (skills ?? []).filter((skill) => skillMatchesSyncFilter(skill, syncFilter) && (!needle || matchesQuery(skill, needle))),
    [skills, needle, syncFilter],
  )
  const { totalPages, currentPage, visible } = paginate(filteredSkills, page)

  return (
    <div className="space-y-6">
      <ListPageHeader title={t('skillsTitle')} />

      {error !== null && (
        <Alert variant="error">
          <AlertTitle>{t('alertCouldNotLoadSkills')}</AlertTitle>
          <AlertDescription>{getErrorMessage(error, 'alertCouldNotLoadSkills')}</AlertDescription>
        </Alert>
      )}

      {loading && skills === null ? (
        <PageSkeleton label={t('ariaLoadingSkills')} />
      ) : skills === null ? null : skills.length === 0 ? (
        <EmptyState title={t('emptySkillsIndexTitle')} action={{ to: '/sources', label: t('linkGoToSources') }} />
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <SearchInput value={query} onChange={setQuery} placeholder={t('phSearchSkills')} label={t('ariaSearchSkills')} />
            <SyncFilterChips
              skills={skills}
              value={syncFilter}
              onChange={(next) => update({ sync: next === 'all' ? '' : next })}
            />
          </div>
          {filteredSkills.length === 0 ? (
            <EmptyState title={t('emptySkillsSearch')} />
          ) : (
            <>
              <SkillsIndexTable skills={visible} />
              <ListPagination currentPage={currentPage} totalPages={totalPages} onPageChange={setPage} />
            </>
          )}
        </div>
      )}
    </div>
  )
}
