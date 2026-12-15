import { useState } from 'react'
import { Link, Routes, Route, useParams } from 'react-router-dom'
import { Alert, AlertTitle, AlertDescription } from '@appica/ui-react/alert'
import { Badge } from '@appica/ui-react/badge'
import { Table, TableCaption, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@appica/ui-react/table'
import { ScrollArea } from '@appica/ui-react/scroll-area'
import { Thumbnail } from '@appica/ui-react/thumbnail'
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
    <ScrollArea className="w-full" orientation="horizontal">
      <div className="min-w-[800px]">
        <Table aria-label={t('captionSourcesIndex')}>
          <TableCaption className="sr-only">{t('captionSourcesIndex')}</TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead>{t('colName')}</TableHead>
              <TableHead>{t('colKind')}</TableHead>
              <TableHead>{t('colLocation')}</TableHead>
              <TableHead>{t('colStatus')}</TableHead>
              <TableHead className="text-end">{t('colSkills')}</TableHead>
              <TableHead>{t('colLastChecked')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sources.map((s) => (
              <TableRow key={s.id}>
                <TableCell className="font-medium text-foreground-strong">
                  <span className="flex items-center gap-2.5">
                    <Thumbnail variant="icon-soft" size="sm" shape="rounded" aria-hidden>
                      <SourceLocationIcon source={s} />
                    </Thumbnail>
                    <Link to={resourcePath('/sources', s.id, s.name)} state={linkState} className="underline decoration-border underline-offset-2 hover:decoration-foreground">
                      {s.name}
                    </Link>
                  </span>
                </TableCell>
                <TableCell>
                  <Badge variant="soft">{s.kind}</Badge>
                </TableCell>
                <TableCell className="text-foreground-muted" title={s.location}>{truncate(s.location)}</TableCell>
                <TableCell>
                  <SourceStatusBadge available={s.available} />
                </TableCell>
                <TableCell className="text-end tabular-nums">{s.entry_count}</TableCell>
                <TableCell className="text-foreground-muted text-xs">
                  <RelativeTime value={s.last_checked_at} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </ScrollArea>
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
        <Alert variant="error">
          <AlertTitle>{t('alertCouldNotLoadSources')}</AlertTitle>
          <AlertDescription>{getErrorMessage(error, 'alertCouldNotLoadSources')}</AlertDescription>
        </Alert>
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
