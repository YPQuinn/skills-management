import { useEffect, useState } from 'react'
import { Button } from '@appica/ui-react/button'
import { Alert, AlertTitle, AlertDescription } from '@appica/ui-react/alert'
import { Field, FieldLabel } from '@appica/ui-react/field'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@appica/ui-react/select'
import { Spinner } from '@appica/ui-react/spinner'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogBody,
  AlertDialogFooter,
} from '@appica/ui-react/alert-dialog'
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
    <AlertDialog open={open} onOpenChange={(next) => !next && !pending && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('rebindSkillTitle', { name: skill.name })}</AlertDialogTitle>
          <AlertDialogDescription>{t('rebindSkillDesc')}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogBody className="space-y-4">
          <Field name="source">
            <FieldLabel>{t('rebindSelectSource')}</FieldLabel>
            <Select
              value={sourceId}
              onValueChange={(v) => setSourceId(String(v))}
              items={Object.fromEntries(sources.map((s) => [String(s.id), s.name]))}
            >
              <SelectTrigger aria-label={t('rebindSelectSource')}>
                <SelectValue placeholder={t('phSelectSource')} />
              </SelectTrigger>
              <SelectContent>
                {sources.map((s) => (
                  <SelectItem key={s.id} value={String(s.id)}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          <Field name="entry">
            <FieldLabel>{t('rebindSelectEntry')}</FieldLabel>
            <Select
              value={entry}
              onValueChange={(v) => setEntry(String(v))}
              disabled={!detail}
              items={Object.fromEntries(
                (detail?.inventory || []).map((e) => [e.relative_dir, `${e.name} (${e.relative_dir})`]),
              )}
            >
              <SelectTrigger aria-label={t('rebindSelectEntry')}>
                <SelectValue placeholder={t('phSelectEntry')} />
              </SelectTrigger>
              <SelectContent>
                {(detail?.inventory || []).map((e) => (
                  <SelectItem key={e.relative_dir} value={e.relative_dir}>
                    {e.name} ({e.relative_dir})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          {selected && (
            <p className="text-sm text-foreground-muted">{identical ? t('rebindIdentical') : t('rebindConflict')}</p>
          )}
          {loadError !== null && (
            <Alert variant="error">
              <AlertTitle>{t(loadError.titleKey)}</AlertTitle>
              <AlertDescription>{getErrorMessage(loadError.error, loadError.fallbackKey)}</AlertDescription>
            </Alert>
          )}
          {error !== null && (
            <Alert variant="error">
              <AlertTitle>{t('alertCleanupFailed')}</AlertTitle>
              <AlertDescription>{getErrorMessage(error, 'errCleanupFailed')}</AlertDescription>
            </Alert>
          )}
        </AlertDialogBody>
        <AlertDialogFooter>
          <Button variant="soft" disabled={pending} onClick={onClose}>
            {t('btnCancel')}
          </Button>
          <Button
            disabled={pending || !sourceId || !entry}
            focusableWhenDisabled
            onClick={() => onConfirm(Number(sourceId), entry)}
          >
            {pending && <Spinner data-icon="start" currentColor className="text-[1.2em]" />}
            {pending ? t('btnRebinding') : t('btnRebind')}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
