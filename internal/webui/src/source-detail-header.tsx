import { TonePageHeader } from '@/components/tone/page-header'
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
    <TonePageHeader
      breadcrumb={<BackLink to="/sources" label={t('linkAllSources')} />}
      title={source.name}
      status={<SourceStatusBadge available={source.available} size="md" />}
      meta={
        <span className="flex min-w-0 items-start gap-1.5 break-all">
          <SourceLocationIcon source={source} />
          {isURL ? (
            <a
              href={source.location}
              target="_blank"
              rel="noreferrer noopener"
              className="min-w-0 underline-offset-2 hover:text-[var(--tone-ink)] hover:underline"
            >
              {source.location}
            </a>
          ) : (
            <span className="min-w-0">{source.location}</span>
          )}
        </span>
      }
      actions={
        sourceId !== null && (
          <>
            <SourceRenameAction sourceId={sourceId} name={source.name} />
            <SourceDeleteAction sourceId={sourceId} name={source.name} />
          </>
        )
      }
    />
  )
}
