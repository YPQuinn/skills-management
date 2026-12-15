import { useState } from 'react'
import { Alert, AlertTitle, AlertDescription } from '@appica/ui-react/alert'
import { fetchTargetAdapters, fetchTargets, type TargetAdapter, type TargetSummary } from './target-api'
import { adapterLabel } from './target-labels'
import { RegisterTargetForm } from './register-target-form'
import { ResourceCreateDialog } from './resource-create-dialog'
import { TargetTable } from './target-table'
import { useLocale, type LocaleContextType } from './locale-context'
import { useResource } from './use-resource'
import { useListParams } from './use-list-params'
import { paginate } from './pagination-items'
import { ListPagination } from './list-pagination'
import { EmptyState, ListPageHeader, PageSkeleton, SearchInput } from './page-parts'

function loadTargetsIndex(signal: AbortSignal) {
  return Promise.all([fetchTargetAdapters().catch(() => []), fetchTargets(signal)]).then(
    ([adapters, targets]) => ({ adapters, targets }),
  )
}

function matchesTarget(target: TargetSummary, needle: string, adapters: TargetAdapter[], t: LocaleContextType['t']) {
  return [target.name, target.path, adapterLabel(target.adapter, adapters, t)].some((field) =>
    field.toLowerCase().includes(needle),
  )
}

export function TargetsIndex() {
  const { t, getErrorMessage } = useLocale()
  const { data, error, loading } = useResource(loadTargetsIndex)
  const [createOpen, setCreateOpen] = useState(false)
  const { query, page, setQuery, setPage } = useListParams()
  const adapters = data?.adapters ?? []
  const targets = data?.targets ?? null
  const needle = query.trim().toLowerCase()
  const filtered = (targets ?? []).filter((target) => !needle || matchesTarget(target, needle, adapters, t))
  const { totalPages, currentPage, visible } = paginate(filtered, page)

  return (
    <div className="space-y-6">
      <ListPageHeader title={t('targetsTitle')}>
        <ResourceCreateDialog
          open={createOpen}
          onOpenChange={setCreateOpen}
          title={t('registerTargetTitle')}
          description={t('registerTargetSubtitle')}
          triggerLabel={t('btnAddTarget')}
        >
          <RegisterTargetForm
            adapters={adapters}
            existingIds={new Set((targets ?? []).map((target) => target.id))}
            onRegistered={() => setCreateOpen(false)}
          />
        </ResourceCreateDialog>
      </ListPageHeader>

      {error !== null && (
        <Alert variant="error">
          <AlertTitle>{t('alertCouldNotLoadTargets')}</AlertTitle>
          <AlertDescription>{getErrorMessage(error, 'alertCouldNotLoadTargets')}</AlertDescription>
        </Alert>
      )}

      {loading && targets === null ? (
        <PageSkeleton label={t('ariaLoadingTargets')} />
      ) : targets === null ? null : targets.length === 0 ? (
        <EmptyState title={t('emptyTargetsIndex')} />
      ) : (
        <div className="space-y-4">
          <SearchInput value={query} onChange={setQuery} placeholder={t('phSearchTargets')} label={t('ariaSearchTargets')} />
          {filtered.length === 0 ? (
            <EmptyState title={t('emptyTargetsSearch')} />
          ) : (
            <>
              <TargetTable targets={visible} adapters={adapters} label={t('captionTargetsIndex')} />
              <ListPagination currentPage={currentPage} totalPages={totalPages} onPageChange={setPage} />
            </>
          )}
        </div>
      )}
    </div>
  )
}
