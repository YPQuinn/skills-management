import { useState } from 'react'
import { Link, Routes, Route, useParams } from 'react-router-dom'
import { Alert, AlertTitle, AlertDescription } from '@appica/ui-react/alert'
import { Badge } from '@appica/ui-react/badge'
import { Table, TableCaption, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@appica/ui-react/table'
import { ScrollArea } from '@appica/ui-react/scroll-area'
import { Thumbnail } from '@appica/ui-react/thumbnail'
import { ListPageSkeleton } from './list-page-skeleton'
import { fetchSources } from './source-api'
import { SourceStatusBadge } from './source-status'
import { AddSourceForm } from './add-source-form'
import { SourceDetailPage } from './source-detail'
import { ResourceCreateDialog } from './resource-create-dialog'
import { SourceLocationIcon } from './source-location'
import { useLocale } from './locale-context'
import { useResource } from './use-resource'

export { SourceStatusBadge } from './source-status'
export type { SourceDetail, SourceEntry, SourceIssue, SourceSummary } from './source-api'

function truncate(value: string, max = 48): string {
  return value.length > max ? value.slice(0, max - 1) + '…' : value
}

export function SourcesIndex() {
  const { t, formatTime, getErrorMessage } = useLocale()
  const { data: sources, error, loading } = useResource(fetchSources)
  const [createOpen, setCreateOpen] = useState(false)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{t('sourcesTitle')}</h1>
          <p className="text-foreground-muted text-sm">{t('sourcesSubtitle')}</p>
        </div>
        <ResourceCreateDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          title={t('addSourceTitle')}
          description={t('addSourceSubtitle')}
          triggerLabel={t('btnAddSource')}
        >
          <AddSourceForm onCreated={() => setCreateOpen(false)} />
        </ResourceCreateDialog>
      </div>

      {error !== null && (
        <Alert variant="error">
          <AlertTitle>{t('alertCouldNotLoadSources')}</AlertTitle>
          <AlertDescription>{getErrorMessage(error, 'alertCouldNotLoadSources')}</AlertDescription>
        </Alert>
      )}

      {loading && sources === null ? (
        <ListPageSkeleton label={t('ariaLoadingSources')} />
      ) : sources === null ? null : sources.length === 0 ? (
        <p className="text-foreground-muted">{t('emptySourcesIndex')}</p>
      ) : (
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
                        <Link to={`/sources/${encodeURIComponent(s.name)}`} className="underline decoration-border underline-offset-2 hover:decoration-foreground">
                          {s.name}
                        </Link>
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge variant="soft">{s.kind}</Badge>
                    </TableCell>
                    <TableCell className="text-foreground-muted" title={s.location}>{truncate(s.location)}</TableCell>
                    <TableCell>
                      <SourceStatusBadge available={s.available} stale={s.stale} />
                    </TableCell>
                    <TableCell className="text-end tabular-nums">{s.entry_count}</TableCell>
                    <TableCell className="text-foreground-muted">{formatTime(s.last_checked_at)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </ScrollArea>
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
