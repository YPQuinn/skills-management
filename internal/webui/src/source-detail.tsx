import { useCallback, useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Alert, AlertTitle, AlertDescription } from '@appica/ui-react/alert'
import { checkSource, fetchSource } from './source-api'
import { fetchSkills } from './skill-api'
import type { Skill } from './skill-api'
import { SourceInventory } from './source-inventory'
import { SourceSyncButton, SourceSyncStatus } from './source-sync'
import { useSourceSync } from './use-source-sync'
import { summarizeBoundSync } from './source-sync-summary'
import { SourceReplaceDialog } from './source-replace-dialog'
import { SourceFacts } from './source-facts'
import { SourceIssuesList } from './source-issues-list'
import { SourceDetailHeader } from './source-detail-header'
import { diffInventory, inventoryUnchanged } from './source-inventory-diff'
import { useSourceImport } from './use-source-import'
import { BackLink } from './back-link'
import { DetailLoadError, PageSkeleton } from './page-parts'
import { useLocale } from './locale-context'
import { useNotifySuccess } from './notify-success'
import { isAbortError } from './api'
import { useResource } from './use-resource'

export function SourceDetailPage() {
  const { name = '' } = useParams()
  const { t, formatTime, getErrorMessage } = useLocale()
  const notifySuccess = useNotifySuccess()
  const loadSource = useCallback((signal: AbortSignal) => fetchSource(name, signal), [name])
  const { data: source, setData: setSource, error } = useResource(loadSource)
  const { data: skills, error: skillsError, reload: loadSkills } = useResource(fetchSkills)
  const [checkError, setCheckError] = useState<unknown | null>(null)
  const [checking, setChecking] = useState(false)
  const checkInflight = useRef<AbortController | null>(null)
  const sourceId = source?.id ?? null

  useEffect(() => () => checkInflight.current?.abort(), [])

  const {
    selectedDirs,
    setSelectedDirs,
    slugOverrides,
    handleSlugOverrideChange,
    allowLarge,
    setAllowLarge,
    importing,
    importError,
    importResult,
    pendingConflict,
    replacePending,
    replaceError,
    resetImportState,
    handleImport,
    handleConfirmReplace,
    handleDeclineReplace,
  } = useSourceImport(source, sourceId, loadSkills)

  const sync = useSourceSync(sourceId, loadSkills)

  // A Source check replaces the Inventory and nothing else, so its only visible
  // outcome is the list below plus this tally. It reports Inventory entries
  // only: a Source check does not re-evaluate per-Skill Sync Status.
  const runCheck = async () => {
    if (sourceId === null) return
    const before = source?.inventory ?? []
    resetImportState()
    checkInflight.current?.abort()
    const controller = new AbortController()
    checkInflight.current = controller
    setChecking(true)
    setCheckError(null)
    try {
      const data = await checkSource(sourceId, controller.signal)
      setSource(data)
      const change = diffInventory(before, data.inventory)
      notifySuccess(
        inventoryUnchanged(change)
          ? t('toastInventoryUnchanged')
          : t('toastInventoryChanged', { ...change }),
      )
    } catch (err: unknown) {
      if (!isAbortError(err)) setCheckError(err)
    } finally {
      if (checkInflight.current === controller) setChecking(false)
    }
  }

  if (error && !source) {
    return (
      <DetailLoadError
        error={error}
        back={<BackLink to="/sources" label={t('linkAllSources')} />}
        notFoundKey="errSourceNotFound"
        failedKey="alertCouldNotLoadSource"
      />
    )
  }
  if (!source) {
    return <PageSkeleton label={t('ariaLoadingSource')} />
  }

  const boundSkills = (skills ?? []).filter((sk) => sk.binding?.source_id === source.id)
  const boundSkillMap = new Map<string, Skill>(
    boundSkills.map((sk) => [sk.binding!.relative_dir, sk]),
  )

  return (
    <div className="space-y-6">
      <SourceDetailHeader source={source} sourceId={sourceId} />

      {checkError !== null && (
        <Alert variant="error">
          <AlertTitle>{t('alertCheckSourceFailed')}</AlertTitle>
          <AlertDescription>{getErrorMessage(checkError, 'errCheckingSourceFailed')}</AlertDescription>
        </Alert>
      )}

      {skillsError !== null && (
        <Alert variant="error">
          <AlertTitle>{t('alertCouldNotLoadSkills')}</AlertTitle>
          <AlertDescription>{getErrorMessage(skillsError, 'alertCouldNotLoadSkills')}</AlertDescription>
        </Alert>
      )}

      {importError !== null && (
        <Alert variant="error">
          <AlertTitle>{t('alertImportFailed')}</AlertTitle>
          <AlertDescription>{getErrorMessage(importError, 'errImportingSkillsFailed')}</AlertDescription>
        </Alert>
      )}

      {!source.available && source.last_error && (
        <Alert variant="error">
          <AlertTitle>{t('alertSourceUnavailable')}</AlertTitle>
          <AlertDescription>
            {t('descSourceUnavailable', {
              error: source.last_error,
              time: formatTime(source.last_successful_check_at),
            })}
          </AlertDescription>
        </Alert>
      )}

      <SourceFacts source={source} />

      <SourceInventory
        inventory={source.inventory}
        available={source.available}
        lastCheckedAt={source.last_checked_at}
        checking={checking}
        onCheck={() => void runCheck()}
        boundSkillMap={boundSkillMap}
        selectedDirs={selectedDirs}
        setSelectedDirs={setSelectedDirs}
        slugOverrides={slugOverrides}
        onSlugOverrideChange={handleSlugOverrideChange}
        allowLarge={allowLarge}
        setAllowLarge={setAllowLarge}
        importing={importing}
        importResult={importResult}
        onImport={async (options) => {
          const res = await handleImport(options)
          if (res !== null && res.summary.failed === 0 && res.summary.skipped_conflict === 0) {
            notifySuccess(t('toastImported'))
          }
        }}
        syncAction={
          boundSkills.length > 0 ? (
            <SourceSyncButton
              syncing={sync.syncing}
              onRun={sync.run}
              lastEvaluatedAt={summarizeBoundSync(boundSkills).lastEvaluatedAt}
            />
          ) : null
        }
        syncStatus={<SourceSyncStatus boundSkills={boundSkills} error={sync.error} />}
      />

      <SourceIssuesList issues={source.issues} />

      <SourceReplaceDialog
        pendingConflict={pendingConflict}
        replacePending={replacePending}
        replaceError={replaceError}
        onConfirm={handleConfirmReplace}
        onDecline={handleDeclineReplace}
      />
    </div>
  )
}
