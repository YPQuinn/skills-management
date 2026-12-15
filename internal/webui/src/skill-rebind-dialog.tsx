import { useEffect, useState } from 'react'
import { ToneButton } from '@/components/ui/button'
import { ToneCallout } from '@/components/ui/callout'
import { ToneDialog } from '@/components/ui/dialog'
import { ToneField } from '@/components/ui/field'
import { ToneSelect } from '@/components/ui/select'
import type { Skill } from './skill-api'
import { fetchSource, fetchSources } from './source-api'
import type { SourceDetail, SourceSummary } from './source-api'
import { isAbortError } from './api'
import type { DictionaryKey } from './locale-dictionary'
import { useLocale } from './locale-context'

interface LoadError {
  error: unknown
  titleKey: DictionaryKey
  fallbackKey: DictionaryKey
}

export function RebindDialog({
  skill,
  open,
  pending,
  error,
  onClose,
  onConfirm,
}: {
  skill: Skill
  open: boolean
  pending: boolean
  error: unknown | null
  onClose: () => void
  onConfirm: (sourceId: number, relativeDir: string) => void
}) {
  const { t, getErrorMessage } = useLocale()
  const [sources, setSources] = useState<SourceSummary[]>([])
  const [sourceId, setSourceId] = useState('')
  const [detail, setDetail] = useState<SourceDetail | null>(null)
  const [entry, setEntry] = useState('')
  const [loadError, setLoadError] = useState<LoadError | null>(null)

  useEffect(() => {
    if (!open) return
    setSourceId('')
    setDetail(null)
    setEntry('')
    setLoadError(null)
    const controller = new AbortController()
    fetchSources(controller.signal)
      .then(setSources)
      .catch((err: unknown) => {
        if (isAbortError(err)) return
        setSources([])
        setLoadError({ error: err, titleKey: 'alertCouldNotLoadSources', fallbackKey: 'errServerResponded' })
      })
    return () => controller.abort()
  }, [open])

  useEffect(() => {
    setDetail(null)
    setEntry('')
    if (!sourceId) return
    setLoadError(null)
    const controller = new AbortController()
    fetchSource(Number(sourceId), controller.signal)
      .then(setDetail)
      .catch((err: unknown) => {
        if (isAbortError(err)) return
        setDetail(null)
        setLoadError({ error: err, titleKey: 'alertCouldNotLoadSource', fallbackKey: 'errSourceNotFound' })
      })
    return () => controller.abort()
  }, [sourceId])

  const selected = detail?.inventory.find((e) => e.relative_dir === entry)
  const identical = Boolean(selected && selected.digest && selected.digest === skill.store_digest)

  return (
    <ToneDialog
      role="alertdialog"
      open={open}
      title={t('rebindSkillTitle', { name: skill.name })}
      description={t('rebindSkillDesc')}
      closeDisabled={pending}
      onClose={onClose}
      footer={
        <>
          <ToneButton variant="secondary" size="sm" disabled={pending} onClick={onClose}>
            {t('btnCancel')}
          </ToneButton>
          <ToneButton
            size="sm"
            disabled={!sourceId || !entry}
            loading={pending}
            onClick={() => onConfirm(Number(sourceId), entry)}
          >
            {pending ? t('btnRebinding') : t('btnRebind')}
          </ToneButton>
        </>
      }
    >
      <div className="space-y-4">
        <ToneField label={t('rebindSelectSource')}>
          <ToneSelect
            value={sourceId}
            onValueChange={setSourceId}
            options={sources.map((s) => ({ value: String(s.id), label: s.name }))}
            placeholder={t('phSelectSource')}
          />
        </ToneField>
        <ToneField label={t('rebindSelectEntry')}>
          <ToneSelect
            value={entry}
            onValueChange={setEntry}
            disabled={!detail}
            options={(detail?.inventory || []).map((e) => ({ value: e.relative_dir, label: `${e.name} (${e.relative_dir})` }))}
            placeholder={t('phSelectEntry')}
          />
        </ToneField>
        {selected && (
          <div className="text-[length:var(--tone-text-caption)] text-[var(--tone-ink-muted)]">
            {identical ? t('rebindIdentical') : t('rebindConflict')}
          </div>
        )}
        {loadError !== null && (
          <ToneCallout tone="destructive" title={t(loadError.titleKey)}>
            {getErrorMessage(loadError.error, loadError.fallbackKey)}
          </ToneCallout>
        )}
        {error !== null && (
          <ToneCallout tone="destructive" title={t('alertCleanupFailed')}>
            {getErrorMessage(error, 'errCleanupFailed')}
          </ToneCallout>
        )}
      </div>
    </ToneDialog>
  )
}
