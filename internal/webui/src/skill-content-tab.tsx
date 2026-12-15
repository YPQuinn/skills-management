// The Skill Overview tab: the Skill's own SKILL.md. Frontmatter fields
// render in document order, then the Markdown body. A Store digest change
// made elsewhere (a Synchronization action) refetches the content; the
// digest change this tab causes itself does not.
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Info } from 'lucide-react'
import { ToneCallout } from '@/components/ui/callout'
import { ToneSpinner } from '@/components/ui/spinner'
import { ToneSwitch } from '@/components/ui/switch'
import { ToneTooltip } from '@/components/ui/tooltip'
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

const HEADING = 'text-[length:var(--tone-text-base)] font-semibold text-[var(--tone-ink)]'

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
      <ToneCallout tone="destructive" title={t('alertCouldNotLoadContent')}>
        {getErrorMessage(error, 'errLoadingSkillContentFailed')}
      </ToneCallout>
    )
  }

  if (!content) {
    return <ToneSpinner label={t('ariaLoadingSkillContent')} />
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

  // Two flat sections split by a hairline: the body's own code blocks and
  // tables keep their frames without sitting inside a second one.
  return (
    <div className="space-y-6 text-[length:var(--tone-text-caption)]">
      <section className="space-y-4">
        <h2 className={HEADING}>{t('titleFrontmatter')}</h2>

        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <ToneSwitch
              checked={modelInvocationDisabled}
              onCheckedChange={onToggleModelInvocation}
              disabled={saving}
              label={t('labelDisableModelInvocation')}
            />
            <ToneTooltip content={t('tipDisableModelInvocation')}>
              <span tabIndex={0} className="tone-focus inline-flex cursor-help rounded-[var(--tone-radius-sm)] text-[var(--tone-ink-muted)]">
                <Info size={14} strokeWidth={1.5} aria-label={t('labelDisableModelInvocation')} />
              </span>
            </ToneTooltip>
          </div>
          {saveError != null && (
            <div role="alert" className="text-[length:var(--tone-text-sm)] text-[var(--tone-danger-ink)]">
              {getErrorMessage(saveError, 'errUpdatingSkillFailed')}
            </div>
          )}
        </div>

        {otherFields.length > 0 && (
          <dl className="space-y-2">
            {otherFields.map((field) => (
              <div key={field.key} className="grid gap-0.5 sm:grid-cols-[10rem_minmax(0,1fr)] sm:gap-4">
                <dt className="truncate font-mono text-[length:var(--tone-text-sm)] text-[var(--tone-ink-muted)]">{field.key}</dt>
                <dd className="whitespace-pre-wrap break-words text-[var(--tone-ink)]">{field.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      <section className="space-y-4 border-t border-[var(--tone-border)] pt-6">
        <h2 className={HEADING}>{t('titleSkillBody')}</h2>
        {content.body.trim() === '' ? (
          <div className="text-[var(--tone-ink-muted)]">{t('emptySkillBody')}</div>
        ) : (
          <Suspense fallback={<ToneSpinner label={t('ariaLoadingSkillContent')} />}>
            <SkillMarkdown body={content.body} />
          </Suspense>
        )}
      </section>
    </div>
  )
}
