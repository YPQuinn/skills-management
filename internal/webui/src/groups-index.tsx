import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert, AlertTitle, AlertDescription } from '@appica/ui-react/alert'
import { Thumbnail } from '@appica/ui-react/thumbnail'
import { ChevronRight, Clock, Folder } from '@appica/icons-react'
import { fetchGroups, type GroupSummary } from './group-api'
import { CreateGroupForm } from './create-group-form'
import { ResourceCreateDialog } from './resource-create-dialog'
import { useLocale } from './locale-context'
import { useResource } from './use-resource'
import { paginate } from './pagination-items'
import { ListPagination } from './list-pagination'
import { RelativeTime } from './relative-time'
import { EmptyState, ListPageHeader, PageSkeleton, SearchInput } from './page-parts'
import { useListLinkState, useListParams } from './use-list-params'
import { resourcePath } from './api'

function GroupList({ groups }: { groups: GroupSummary[] }) {
  const { t } = useLocale()
  const linkState = useListLinkState()
  return (
    <ul aria-label={t('captionGroupsIndex')} className="space-y-3">
      {groups.map((group) => (
        <li key={group.id}>
          <Link
            to={resourcePath('/groups', group.id, group.name)}
            state={linkState}
            aria-label={group.name}
            className="flex items-center gap-4 rounded-xl border border-border bg-background px-5 py-4 shadow-sm transition hover:bg-background-muted hover:shadow-md"
          >
            <Thumbnail variant="icon-primary" size="lg" shape="rounded" aria-hidden>
              <Folder />
            </Thumbnail>
            <div className="min-w-0 flex-1">
              <div className="truncate font-semibold text-foreground-strong">{group.name}</div>
              <div className="mt-1 flex items-center gap-1 text-sm text-foreground-muted">
                <Clock className="size-3.5 shrink-0" />
                <RelativeTime value={group.updated_at} />
              </div>
            </div>
            <div className="text-end">
              <div className="text-2xl font-semibold tabular-nums text-foreground-strong">{group.member_count}</div>
              <div className="text-xs text-foreground-muted">{t('colSkillCount')}</div>
            </div>
            <ChevronRight className="size-5 shrink-0 text-foreground-muted" />
          </Link>
        </li>
      ))}
    </ul>
  )
}

export function GroupsIndex() {
  const { t, getErrorMessage } = useLocale()
  const { data: groups, error, loading } = useResource(fetchGroups)
  const [createOpen, setCreateOpen] = useState(false)
  const { query, page, setQuery, setPage } = useListParams()
  const needle = query.trim().toLowerCase()
  const filtered = (groups ?? []).filter((g) => !needle || g.name.toLowerCase().includes(needle))
  const { totalPages, currentPage, visible } = paginate(filtered, page)

  return (
    <div className="space-y-6">
      <ListPageHeader title={t('groupsTitle')}>
        <ResourceCreateDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          title={t('createGroupTitle')}
          description={t('createGroupSubtitle')}
          triggerLabel={t('btnCreateGroup')}
        >
          <CreateGroupForm onCreated={() => setCreateOpen(false)} />
        </ResourceCreateDialog>
      </ListPageHeader>

      {error !== null && (
        <Alert variant="error">
          <AlertTitle>{t('alertCouldNotLoadGroups')}</AlertTitle>
          <AlertDescription>{getErrorMessage(error, 'alertCouldNotLoadGroups')}</AlertDescription>
        </Alert>
      )}

      {loading && groups === null ? (
        <PageSkeleton label={t('ariaLoadingGroups')} />
      ) : groups === null ? null : groups.length === 0 ? (
        <EmptyState title={t('emptyGroupsIndex')} />
      ) : (
        <div className="space-y-4">
          <SearchInput value={query} onChange={setQuery} placeholder={t('phSearchGroups')} label={t('ariaSearchGroups')} />
          {filtered.length === 0 ? (
            <EmptyState title={t('emptyGroupsSearch')} />
          ) : (
            <>
              <GroupList groups={visible} />
              <ListPagination currentPage={currentPage} totalPages={totalPages} onPageChange={setPage} />
            </>
          )}
        </div>
      )}
    </div>
  )
}
