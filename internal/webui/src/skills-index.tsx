import { useMemo, useState, type ChangeEvent } from 'react'
import { Link } from 'react-router-dom'
import { Alert, AlertTitle, AlertDescription } from '@appica/ui-react/alert'
import { Input } from '@appica/ui-react/input'
import { ListPageSkeleton } from './list-page-skeleton'
import { ArrowRight, Search } from '@appica/icons-react'
import { fetchSkills } from './skill-api'
import { paginate } from './pagination-items'
import { ListPagination } from './list-pagination'
import { useResource } from './use-resource'
import { SyncFilterChips } from './sync-filter-chips'
import { skillMatchesSyncFilter, type SyncFilter } from './sync-filter'
import { useLocale } from './locale-context'
import { SkillsIndexTable } from './skills-index-table'

export function SkillsIndex() {
  const { t, getErrorMessage } = useLocale()
  const { data: skills, error, loading } = useResource(fetchSkills)
  const [query, setQuery] = useState('')
  const [syncFilter, setSyncFilter] = useState<SyncFilter>('all')
  const [page, setPage] = useState(1)

  const trimmedQuery = query.trim()
  const filteredSkills = useMemo(() => {
    if (skills === null) return []
    const needle = trimmedQuery.toLowerCase()
    return skills.filter((skill) => {
      if (!skillMatchesSyncFilter(skill, syncFilter)) return false
      if (needle === '') return true
      return skill.name.toLowerCase().includes(needle)
    })
  }, [skills, trimmedQuery, syncFilter])

  const { totalPages, currentPage, visible: visibleSkills } = paginate(filteredSkills, page)

  const handleQueryChange = (event: ChangeEvent<HTMLInputElement>) => {
    setQuery(event.target.value)
    setPage(1)
  }

  const handleClearQuery = () => {
    setQuery('')
    setPage(1)
  }

  const handleSyncFilterChange = (next: SyncFilter) => {
    setSyncFilter(next)
    setPage(1)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{t('skillsTitle')}</h1>
          <p className="text-foreground-muted text-sm">{t('skillsSubtitle')}</p>
        </div>
      </div>

      {error !== null && (
        <Alert variant="error">
          <AlertTitle>{t('alertCouldNotLoadSkills')}</AlertTitle>
          <AlertDescription>{getErrorMessage(error, 'alertCouldNotLoadSkills')}</AlertDescription>
        </Alert>
      )}

      {loading && skills === null ? (
        <ListPageSkeleton label={t('ariaLoadingSkills')} />
      ) : skills === null ? null : skills.length === 0 ? (
        <div className="rounded-xl border border-border bg-background p-8 text-center space-y-3">
          <p className="text-foreground-muted">{t('emptySkillsIndexTitle')}</p>
          <p className="text-sm text-foreground-muted">{t('emptySkillsIndexSubtitle')}</p>
          <Link
            to="/sources"
            className="inline-flex items-center gap-1 text-sm font-medium underline decoration-border underline-offset-2 hover:decoration-foreground"
          >
            {t('linkGoToSources')}
            <ArrowRight className="size-4" />
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <Input
              className="w-full max-w-xs"
              value={query}
              onChange={handleQueryChange}
              onClear={handleClearQuery}
              clearable
              startSlot={<Search />}
              placeholder={t('phSearchSkills')}
              aria-label={t('ariaSearchSkills')}
            />
            <SyncFilterChips skills={skills} value={syncFilter} onChange={handleSyncFilterChange} />
          </div>
          {filteredSkills.length === 0 ? (
            <div role="status" className="rounded-xl border border-border bg-background p-8 text-center">
              <p className="text-foreground-muted">{t('emptySkillsSearch')}</p>
            </div>
          ) : (
            <>
              <SkillsIndexTable skills={visibleSkills} />
              <ListPagination currentPage={currentPage} totalPages={totalPages} onPageChange={setPage} />
            </>
          )}
        </div>
      )}
    </div>
  )
}
