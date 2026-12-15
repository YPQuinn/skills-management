import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { ToneButton } from '@/components/ui/button'
import { ToneCallout } from '@/components/ui/callout'
import { ToneCollapsible } from '@/components/ui/collapsible'
import { ToneField } from '@/components/ui/field'
import { ToneInput } from '@/components/ui/input'
import { ToneSelect } from '@/components/ui/select'
import { createSource } from './source-api'
import { useLocale } from './locale-context'
import { isAbortError, resourcePath } from './api'

export function AddSourceForm({ onCreated }: { onCreated?: () => void }) {
  const navigate = useNavigate()
  const { t, getErrorMessage } = useLocale()
  const [kind, setKind] = useState<'local' | 'git'>('git')
  const [location, setLocation] = useState('')
  const [name, setName] = useState('')
  const [ref, setRef] = useState('')
  const [subpath, setSubpath] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<unknown | null>(null)

  const inflight = useRef<AbortController | null>(null)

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
      const body: Record<string, string> = { kind, location: location.trim() }
      if (name.trim()) body.name = name.trim()
      if (kind === 'git' && ref.trim()) body.ref = ref.trim()
      if (kind === 'git' && subpath.trim()) body.subpath = subpath.trim()
      const created = await createSource(body, controller.signal)
      if (inflight.current !== controller) return

      setLocation('')
      setName('')
      setRef('')
      setSubpath('')
      onCreated?.()
      navigate(resourcePath('/sources', created.id, created.name))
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
        <ToneCallout tone="destructive" title={t('alertRegistrationFailed')}>
          {getErrorMessage(error, 'errRegisteringSourceFailed')}
        </ToneCallout>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <ToneField name="kind" label={t('labelKind')}>
          <ToneSelect
            value={kind}
            onValueChange={(v) => { setKind(v as 'local' | 'git'); setError(null) }}
            options={[
              { value: 'local', label: t('optLocalDir') },
              { value: 'git', label: t('optGitRepo') },
            ]}
          />
        </ToneField>
        <ToneField name="name" label={t('labelNameOptional')}>
          <ToneInput value={name} onChange={(e) => setName(e.target.value)} placeholder={t('phName')} />
        </ToneField>
        <ToneField name="location" label={t('labelLocation')} className="sm:col-span-2">
          <ToneInput
            value={location}
            onChange={(e) => { setLocation(e.target.value); setError(null) }}
            placeholder={kind === 'local' ? t('phLocationLocal') : t('phLocationGit')}
            required
          />
        </ToneField>
        {kind === 'git' && (
          <ToneCollapsible className="sm:col-span-2" trigger={t('addSourceAdvanced')}>
            <div className="grid gap-4 pt-4 sm:grid-cols-2">
              <ToneField name="ref" label={t('labelRefOptional')}>
                <ToneInput value={ref} onChange={(e) => setRef(e.target.value)} placeholder={t('phRef')} />
              </ToneField>
              <ToneField name="subpath" label={t('labelSubpathOptional')}>
                <ToneInput value={subpath} onChange={(e) => setSubpath(e.target.value)} placeholder={t('phSubpath')} />
              </ToneField>
            </div>
          </ToneCollapsible>
        )}
      </div>

      <ToneButton type="submit" loading={loading}>
        {loading ? t('btnCheckingSource') : t('btnRegisterAndCheck')}
      </ToneButton>
    </form>
  )
}
