import { useMemo } from 'react'
import { Search } from 'lucide-react'
import { ToneCallout } from '@/components/ui/callout'
import { ToneInput } from '@/components/ui/input'
import { fetchSkills, type Skill } from './skill-api'
import { paginate } from './pagination-items'
import { ListPagination } from './list-pagination'
import { useResource } from './use-resource'
import { useListParams } from './use-list-params'
import { SyncFilterChips } from './sync-filter-chips'
import { SYNC_FILTERS, skillMatchesSyncFilter, type SyncFilter } from './sync-filter'
import { useLocale } from './locale-context'
import { SkillsIndexTable } from './skills-index-table'
import { EmptyState, ListPageHeader, PageSkeleton } from './page-parts'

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
        <ToneCallout tone="destructive" title={t('alertCouldNotLoadSkills')}>
          {getErrorMessage(error, 'alertCouldNotLoadSkills')}
        </ToneCallout>
      )}

      {loading && skills === null ? (
        <PageSkeleton label={t('ariaLoadingSkills')} />
      ) : skills === null ? null : skills.length === 0 ? (
        <EmptyState title={t('emptySkillsIndexTitle')} action={{ to: '/sources', label: t('linkGoToSources') }} />
      ) : (
        <div className="space-y-4">
          {/* The search spans four fields, so it gets room for its full placeholder before the filters wrap. */}
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <ToneInput
              wrapperClassName="w-full lg:w-96 lg:shrink-0"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onClear={() => setQuery('')}
              clearable
              leadingIcon={<Search size={14} strokeWidth={1.5} />}
              placeholder={t('phSearchSkills')}
              aria-label={t('ariaSearchSkills')}
            />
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
