// The Skill Overview tab: the Skill's own SKILL.md. Frontmatter fields
// render in document order, then the Markdown body. A Store digest change
// made elsewhere (a Synchronization action) refetches the content; the
// digest change this tab causes itself does not.
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Alert, AlertTitle, AlertDescription } from '@appica/ui-react/alert'
import { Spinner } from '@appica/ui-react/spinner'
import { Switch } from '@appica/ui-react/switch'
import { Tooltip, TooltipTrigger, TooltipContent } from '@appica/ui-react/tooltip'
import { InfoCircle } from '@appica/icons-react'
import { fetchSkill, fetchSkillContent, setSkillModelInvocationDisabled } from './skill-api'
import type { Skill } from './skill-api'
import { useLocale } from './locale-context'
import { useResource } from './use-resource'

// react-markdown and remark-gfm load only when a body is rendered, keeping
// them out of the Skills entry chunk.
const SkillMarkdown = lazy(() => import('./skill-markdown'))

// The disable-model-invocation frontmatter field is a boolean the operator
// toggles from a Switch, not a raw text field; it is lifted out of the
// Attributes list and rendered as its own control.
const DISABLE_MODEL_INVOCATION = 'disable-model-invocation'

export function SkillContentTab({ skill, onSkillUpdated }: { skill: Skill; onSkillUpdated: (skill: Skill) => void }) {
  const { t, getErrorMessage } = useLocale()
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<unknown | null>(null)
  const loadContent = useCallback((signal: AbortSignal) => fetchSkillContent(skill.id, signal), [skill.id])
  const { data: content, setData: setContent, error, reload } = useResource(loadContent)
  const shownDigest = useRef(skill.store_digest)

  useEffect(() => {
    if (skill.store_digest === shownDigest.current) return
    shownDigest.current = skill.store_digest
    reload()
  }, [skill.store_digest, reload])

  if (error && !content) {
    return (
      <Alert variant="error">
        <AlertTitle>{t('alertCouldNotLoadContent')}</AlertTitle>
        <AlertDescription>{getErrorMessage(error, 'errLoadingSkillContentFailed')}</AlertDescription>
      </Alert>
    )
  }

  if (!content) {
    return <Spinner className="text-3xl text-foreground-muted" aria-label={t('ariaLoadingSkillContent')} />
  }

  const modelInvocationField = content.frontmatter.find((f) => f.key === DISABLE_MODEL_INVOCATION)
  const otherFields = content.frontmatter.filter((f) => f.key !== DISABLE_MODEL_INVOCATION)
  const modelInvocationDisabled = modelInvocationField?.value.trim().toLowerCase() === 'true'

  const onToggleModelInvocation = (checked: boolean) => {
    setSaving(true)
    setSaveError(null)
    setSkillModelInvocationDisabled(skill.id, checked)
      .then(async (data) => {
        setContent(data)
        // The edit changes the Store digest and Sync Status; the content shown
        // is already current, so record the new digest before reporting it.
        const next = await fetchSkill(skill.id)
        shownDigest.current = next.store_digest
        onSkillUpdated(next)
      })
      .catch((err: unknown) => setSaveError(err))
      .finally(() => setSaving(false))
  }

  return (
    <div className="space-y-6">
      <div className="border border-border rounded-xl p-4 bg-background">
        <h2 className="text-lg font-semibold">{t('titleFrontmatter')}</h2>

        <div className="mt-3 flex items-center gap-2 text-sm">
          <label className="flex items-center gap-2 select-none">
            <Switch
              checked={modelInvocationDisabled}
              onCheckedChange={onToggleModelInvocation}
              disabled={saving}
            />
            <span>{t('labelDisableModelInvocation')}</span>
          </label>
          <Tooltip>
            <TooltipTrigger
              render={
                <span tabIndex={0} className="cursor-help text-foreground-muted">
                  <InfoCircle className="size-4" aria-label={t('labelDisableModelInvocation')} />
                </span>
              }
            />
            <TooltipContent className="max-w-xs">{t('tipDisableModelInvocation')}</TooltipContent>
          </Tooltip>
        </div>
        {saveError != null && (
          <p className="mt-2 text-sm text-error-emphasis">
            {getErrorMessage(saveError, 'errUpdatingSkillFailed')}
          </p>
        )}

        {otherFields.length > 0 && (
          <dl className="mt-3 space-y-2 text-sm">
            {otherFields.map((field) => (
              <div key={field.key}>
                <dt className="font-mono text-xs text-foreground-muted">{field.key}</dt>
                <dd className="mt-0.5 whitespace-pre-wrap break-words">{field.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      <div className="border border-border rounded-xl p-4 bg-background">
        <h2 className="text-lg font-semibold">{t('titleSkillBody')}</h2>
        {content.body.trim() === '' ? (
          <p className="mt-3 text-sm text-foreground-muted">{t('emptySkillBody')}</p>
        ) : (
          <div className="mt-3">
            <Suspense fallback={<Spinner className="text-2xl text-foreground-muted" aria-label={t('ariaLoadingSkillContent')} />}>
              <SkillMarkdown body={content.body} />
            </Suspense>
          </div>
        )}
      </div>
    </div>
  )
}
