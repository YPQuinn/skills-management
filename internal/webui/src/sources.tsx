import { useState } from 'react'
import { Link, Routes, Route, useParams } from 'react-router-dom'
import { ToneBadge } from '@/components/ui/badge'
import { ToneCallout } from '@/components/ui/callout'
import {
  ToneTable,
  ToneTableBody,
  ToneTableCaption,
  ToneTableCell,
  ToneTableHead,
  ToneTableHeader,
  ToneTableRow,
} from '@/components/ui/table'
import { fetchSources, type SourceSummary } from './source-api'
import { SourceStatusBadge } from './source-status'
import { AddSourceForm } from './add-source-form'
import { SourceDetailPage } from './source-detail'
import { ResourceCreateDialog } from './resource-create-dialog'
import { SourceLocationIcon } from './source-location'
import { useLocale } from './locale-context'
import { useResource } from './use-resource'
import { paginate } from './pagination-items'
import { ListPagination } from './list-pagination'
import { RelativeTime } from './relative-time'
import { EmptyState, ListPageHeader, PageSkeleton, SearchInput } from './page-parts'
import { useListLinkState, useListParams } from './use-list-params'
import { resourcePath } from './api'

export { SourceStatusBadge } from './source-status'
export type { SourceDetail, SourceEntry, SourceIssue, SourceSummary } from './source-api'

function truncate(value: string, max = 48): string {
  return value.length > max ? value.slice(0, max - 1) + '…' : value
}

function matchesSource(source: SourceSummary, needle: string): boolean {
  return [source.name, source.location, source.kind].some((field) => field.toLowerCase().includes(needle))
}

function SourcesTable({ sources }: { sources: SourceSummary[] }) {
  const { t } = useLocale()
  const linkState = useListLinkState()
  return (
    <ToneTable wrapperClassName="overflow-x-auto" className="min-w-[800px]" aria-label={t('captionSourcesIndex')}>
      <ToneTableCaption className="sr-only">{t('captionSourcesIndex')}</ToneTableCaption>
      <ToneTableHeader>
        <ToneTableRow>
          <ToneTableHead>{t('colName')}</ToneTableHead>
          <ToneTableHead>{t('colKind')}</ToneTableHead>
          <ToneTableHead>{t('colLocation')}</ToneTableHead>
          <ToneTableHead>{t('colStatus')}</ToneTableHead>
          <ToneTableHead className="text-end">{t('colSkills')}</ToneTableHead>
          <ToneTableHead className="w-px">{t('colLastChecked')}</ToneTableHead>
        </ToneTableRow>
      </ToneTableHeader>
      <ToneTableBody>
        {sources.map((s) => (
          <ToneTableRow key={s.id}>
            <ToneTableCell className="font-medium text-[var(--tone-ink)]">
              <span className="flex items-center gap-2.5">
                <span
                  aria-hidden
                  className="inline-flex size-7 shrink-0 items-center justify-center rounded-[var(--tone-radius-sm)] bg-[var(--tone-bg-subtle)] text-[var(--tone-ink-muted)]"
                >
                  <SourceLocationIcon source={s} className="size-3.5" />
                </span>
                <Link
                  to={resourcePath('/sources', s.id, s.name)}
                  state={linkState}
                  className="underline-offset-2 hover:underline"
                >
                  {s.name}
                </Link>
              </span>
            </ToneTableCell>
            <ToneTableCell>
              <ToneBadge>{s.kind}</ToneBadge>
            </ToneTableCell>
            <ToneTableCell className="text-[var(--tone-ink-muted)]" title={s.location}>
              {truncate(s.location)}
            </ToneTableCell>
            <ToneTableCell>
              <SourceStatusBadge available={s.available} />
            </ToneTableCell>
            <ToneTableCell className="tone-tabular text-end">{s.entry_count}</ToneTableCell>
            <ToneTableCell className="whitespace-nowrap text-[length:var(--tone-text-sm)] text-[var(--tone-ink-muted)]">
              <RelativeTime value={s.last_checked_at} />
            </ToneTableCell>
          </ToneTableRow>
        ))}
      </ToneTableBody>
    </ToneTable>
  )
}

export function SourcesIndex() {
  const { t, getErrorMessage } = useLocale()
  const { data: sources, error, loading } = useResource(fetchSources)
  const [createOpen, setCreateOpen] = useState(false)
  const { query, page, setQuery, setPage } = useListParams()
  const needle = query.trim().toLowerCase()
  const filtered = (sources ?? []).filter((s) => !needle || matchesSource(s, needle))
  const { totalPages, currentPage, visible } = paginate(filtered, page)

  return (
    <div className="space-y-6">
      <ListPageHeader title={t('sourcesTitle')}>
        <ResourceCreateDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          title={t('addSourceTitle')}
          description={t('addSourceSubtitle')}
          triggerLabel={t('btnAddSource')}
        >
          <AddSourceForm onCreated={() => setCreateOpen(false)} />
        </ResourceCreateDialog>
      </ListPageHeader>

      {error !== null && (
        <ToneCallout tone="destructive" title={t('alertCouldNotLoadSources')}>
          {getErrorMessage(error, 'alertCouldNotLoadSources')}
        </ToneCallout>
      )}

      {loading && sources === null ? (
        <PageSkeleton label={t('ariaLoadingSources')} />
      ) : sources === null ? null : sources.length === 0 ? (
        <EmptyState title={t('emptySourcesIndex')} />
      ) : (
        <div className="space-y-4">
          <SearchInput value={query} onChange={setQuery} placeholder={t('phSearchSources')} label={t('ariaSearchSources')} />
          {filtered.length === 0 ? (
            <EmptyState title={t('emptySourcesSearch')} />
          ) : (
            <>
              <SourcesTable sources={visible} />
              <ListPagination currentPage={currentPage} totalPages={totalPages} onPageChange={setPage} />
            </>
          )}
        </div>
      )}
    </div>
  )
}

export function SourceExplorer() {
  const { name } = useParams()
  return <SourceDetailPage key={name} />
}

export default function Sources() {
  return (
    <Routes>
      <Route path="/" element={<SourcesIndex />} />
      <Route path="/:name" element={<SourceExplorer />} />
    </Routes>
  )
}
