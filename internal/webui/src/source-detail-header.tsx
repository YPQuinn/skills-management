import { SourceStatusBadge } from './source-status'
import type { SourceDetail } from './source-api'
import { SourceLocationIcon } from './source-location'
import { SourceDeleteAction } from './source-delete-action'
import { SourceRenameAction } from './source-rename-action'
import { useLocale } from './locale-context'
import { BackLink } from './back-link'

export function SourceDetailHeader({
  source,
  sourceId,
}: {
  source: SourceDetail
  sourceId: number | null
}) {
  const { t } = useLocale()
  const isURL = /^https?:\/\//i.test(source.location)
  return (
    <div className="flex items-start justify-between gap-4">
      <div>
        <BackLink to="/sources" label={t('linkAllSources')} />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold">{source.name}</h1>
          <SourceStatusBadge available={source.available} size="md" />
        </div>
        <p className="mt-0.5 flex items-start gap-1.5 text-sm text-foreground-muted break-all">
          <SourceLocationIcon source={source} />
          {isURL ? (
            <a
              href={source.location}
              target="_blank"
              rel="noreferrer noopener"
              className="min-w-0 underline decoration-border underline-offset-2 hover:decoration-foreground"
            >
              {source.location}
            </a>
          ) : (
            <span className="min-w-0">{source.location}</span>
          )}
        </p>
      </div>
      {sourceId !== null && (
        <div className="flex items-center gap-2">
          <SourceRenameAction sourceId={sourceId} name={source.name} />
          <SourceDeleteAction sourceId={sourceId} name={source.name} />
        </div>
      )}
    </div>
  )
}
