import { useState } from 'react'
import { Alert, AlertTitle, AlertDescription } from '@appica/ui-react/alert'
import { ListPageSkeleton } from './list-page-skeleton'
import { fetchTargetAdapters, fetchTargets } from './target-api'
import { RegisterTargetForm } from './register-target-form'
import { ResourceCreateDialog } from './resource-create-dialog'
import { TargetTable } from './target-table'
import { useLocale } from './locale-context'
import { useResource } from './use-resource'

function loadTargetsIndex(signal: AbortSignal) {
  return Promise.all([fetchTargetAdapters().catch(() => []), fetchTargets(signal)]).then(
    ([adapters, targets]) => ({ adapters, targets }),
  )
}

export function TargetsIndex() {
  const { t, getErrorMessage } = useLocale()
  const { data, error, loading, reload } = useResource(loadTargetsIndex)
  const [createOpen, setCreateOpen] = useState(false)
  const adapters = data?.adapters ?? []
  const targets = data?.targets ?? null

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">{t('targetsTitle')}</h1>
          <p className="text-foreground-muted text-sm">{t('targetsSubtitle')}</p>
        </div>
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
            onRegistered={() => {
              setCreateOpen(false)
              reload()
            }}
          />
        </ResourceCreateDialog>
      </div>

      {error !== null && (
        <Alert variant="error">
          <AlertTitle>{t('alertCouldNotLoadTargets')}</AlertTitle>
          <AlertDescription>{getErrorMessage(error, 'alertCouldNotLoadTargets')}</AlertDescription>
        </Alert>
      )}

      {loading && targets === null ? (
        <ListPageSkeleton label={t('ariaLoadingTargets')} />
      ) : targets === null ? null : targets.length === 0 ? (
        <p className="text-foreground-muted text-center py-8">{t('emptyTargetsIndex')}</p>
      ) : (
        <TargetTable targets={targets} adapters={adapters} label={t('captionTargetsIndex')} />
      )}
    </div>
  )
}
