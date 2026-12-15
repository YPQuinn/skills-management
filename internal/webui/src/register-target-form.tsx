import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ToneButton } from '@/components/ui/button'
import { ToneCallout } from '@/components/ui/callout'
import { ToneField } from '@/components/ui/field'
import { ToneInput } from '@/components/ui/input'
import { ToneSelect } from '@/components/ui/select'
import { AgentLogo } from './agent-logo'
import { registerTarget, type TargetAdapter, type CreateTargetInput } from './target-api'
import { useLocale } from './locale-context'
import { useNotifySuccess } from './notify-success'
import { isAbortError, resourcePath } from './api'

interface RegisterTargetFormProps {
  adapters: TargetAdapter[]
  // Registering an already-registered location returns that Target, so the
  // caller passes the known IDs to tell the two outcomes apart.
  existingIds: ReadonlySet<number>
  onRegistered?: () => void
}

export function RegisterTargetForm({ adapters, existingIds, onRegistered }: RegisterTargetFormProps) {
  const navigate = useNavigate()
  const { t, getErrorMessage } = useLocale()
  const notify = useNotifySuccess()

  const [mode, setMode] = useState<'builtin' | 'custom'>('builtin')
  const [name, setName] = useState('')
  const [adapter, setAdapter] = useState(adapters.length > 0 ? adapters[0].key : '')
  const [scope, setScope] = useState<'user' | 'project'>('user')
  const [projectRoot, setProjectRoot] = useState('')
  const [customPath, setCustomPath] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<unknown | null>(null)

  // Detection only marks an option; its evidence stays out of the form.
  const adapterOptions = adapters.map((a) => ({
    value: a.key,
    label: a.name,
    icon: <AgentLogo adapterKey={a.key} />,
    description: a.detection.status === 'detected' ? t('statusDetected') : undefined,
  }))
  const inflight = useRef<AbortController | null>(null)

  useEffect(() => {
    if (!adapter && adapters.length > 0) setAdapter(adapters[0].key)
  }, [adapters, adapter])

  useEffect(() => {
    return () => {
      const active = inflight.current
      inflight.current = null
      active?.abort()
    }
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    inflight.current?.abort()
    const controller = new AbortController()
    inflight.current = controller

    setLoading(true)
    setError(null)

    try {
      let input: CreateTargetInput
      if (mode === 'builtin') {
        input = {
          name: name.trim(),
          adapter: adapter || (adapters[0]?.key ?? ''),
          scope,
          project_root: scope === 'project' ? projectRoot.trim() : undefined,
        }
      } else {
        input = {
          name: name.trim(),
          path: customPath.trim(),
        }
      }

      const created = await registerTarget(input, controller.signal)
      if (inflight.current !== controller) return

      setName('')
      setProjectRoot('')
      setCustomPath('')
      // An already-registered location returns that Target: say so, then
      // open it like a new one.
      if (existingIds.has(created.id)) {
        notify(t('toastTargetExists'), { description: t('toastTargetExistsDesc', { name: created.name }) })
      }
      onRegistered?.()
      navigate(resourcePath('/targets', created.id, created.name))
    } catch (err: unknown) {
      if (isAbortError(err)) return
      if (inflight.current === controller) setError(err)
    } finally {
      if (inflight.current === controller) setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error !== null && (
        <ToneCallout tone="destructive" title={t('alertAddTargetFailed')}>
          {getErrorMessage(error, 'errAddingTargetFailed')}
        </ToneCallout>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <ToneField name="mode" label={t('labelTargetKind')}>
          <ToneSelect
            value={mode}
            onValueChange={(v) => setMode(v as 'builtin' | 'custom')}
            options={[
              { value: 'builtin', label: t('optBuiltinAdapter') },
              { value: 'custom', label: t('optCustomTarget') },
            ]}
          />
        </ToneField>

        <ToneField name="name" label={t('labelTargetName')}>
          <ToneInput
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setError(null)
            }}
            placeholder={t('phTargetName')}
          />
        </ToneField>

        {mode === 'builtin' ? (
          <>
            <ToneField name="adapter" label={t('labelSelectAdapter')}>
              <ToneSelect
                value={adapter}
                onValueChange={setAdapter}
                placeholder={t('labelSelectAdapter')}
                disabled={adapters.length === 0}
                options={adapterOptions}
              />
            </ToneField>

            <ToneField name="scope" label={t('labelScope')}>
              <ToneSelect
                value={scope}
                onValueChange={(v) => setScope(v as 'user' | 'project')}
                options={[
                  { value: 'user', label: t('optScopeUser') },
                  { value: 'project', label: t('optScopeProject') },
                ]}
              />
            </ToneField>

            {scope === 'project' && (
              <ToneField name="projectRoot" label={t('labelProjectRoot')} className="sm:col-span-2">
                <ToneInput
                  value={projectRoot}
                  onChange={(e) => setProjectRoot(e.target.value)}
                  placeholder={t('phProjectRoot')}
                  required
                />
              </ToneField>
            )}
          </>
        ) : (
          <ToneField name="customPath" label={t('labelCustomPath')} className="sm:col-span-2">
            <ToneInput
              value={customPath}
              onChange={(e) => setCustomPath(e.target.value)}
              placeholder={t('phCustomPath')}
              required
            />
          </ToneField>
        )}
      </div>

      <ToneButton type="submit" loading={loading}>
        {loading ? t('btnAddingTarget') : t('btnSubmitTarget')}
      </ToneButton>
    </form>
  )
}
