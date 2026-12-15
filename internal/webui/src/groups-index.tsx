import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Clock, Folder } from 'lucide-react'
import { ToneCallout } from '@/components/ui/callout'
import { ToneCard } from '@/components/ui/card'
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

// One card, one row per Group: the rows share the card's edge instead of each drawing its own.
function GroupList({ groups }: { groups: GroupSummary[] }) {
  const { t } = useLocale()
  const linkState = useListLinkState()
  return (
    <ToneCard className="overflow-hidden">
      <ul aria-label={t('captionGroupsIndex')} className="divide-y divide-[var(--tone-border-subtle)]">
        {groups.map((group) => (
          <li key={group.id}>
            <Link
              to={resourcePath('/groups', group.id, group.name)}
              state={linkState}
              aria-label={group.name}
              className="tone-focus flex items-center gap-4 px-4 py-3 transition-colors hover:bg-[var(--tone-bg-hover)]"
            >
              <span
                aria-hidden
                className="inline-flex size-9 shrink-0 items-center justify-center rounded-[var(--tone-radius-md)] bg-[var(--tone-bg-subtle)] text-[var(--tone-ink-muted)]"
              >
                <Folder size={16} strokeWidth={1.5} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium text-[var(--tone-ink)]">{group.name}</div>
                <div className="mt-0.5 flex items-center gap-1 text-[length:var(--tone-text-sm)] text-[var(--tone-ink-muted)]">
                  <Clock size={12} strokeWidth={1.5} className="shrink-0" aria-hidden />
                  <RelativeTime value={group.updated_at} />
                </div>
              </div>
              <div className="text-end">
                <div className="tone-tabular text-[length:var(--tone-text-lg)] font-semibold text-[var(--tone-ink)]">
                  {group.member_count}
                </div>
                <div className="text-[length:var(--tone-text-xs)] text-[var(--tone-ink-muted)]">{t('colSkillCount')}</div>
              </div>
              <ChevronRight size={16} strokeWidth={1.5} className="shrink-0 text-[var(--tone-ink-muted)]" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </ToneCard>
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
        <ToneCallout tone="destructive" title={t('alertCouldNotLoadGroups')}>
          {getErrorMessage(error, 'alertCouldNotLoadGroups')}
        </ToneCallout>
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
