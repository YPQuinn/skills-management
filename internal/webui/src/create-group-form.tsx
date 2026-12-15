import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { ToneButton } from '@/components/ui/button'
import { ToneCallout } from '@/components/ui/callout'
import { ToneField } from '@/components/ui/field'
import { ToneInput } from '@/components/ui/input'
import { createGroup } from './group-api'
import { useLocale } from './locale-context'
import { isAbortError, resourcePath } from './api'

interface CreateGroupFormProps {
  onCreated?: () => void
}

export function CreateGroupForm({ onCreated }: CreateGroupFormProps) {
  const navigate = useNavigate()
  const { t, getErrorMessage } = useLocale()
  const [name, setName] = useState('')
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
    const trimmed = name.trim()
    if (!trimmed) return

    inflight.current?.abort()
    const controller = new AbortController()
    inflight.current = controller

    setLoading(true)
    setError(null)
    try {
      const created = await createGroup(trimmed, controller.signal)
      if (inflight.current !== controller) return

      setName('')
      onCreated?.()
      navigate(resourcePath('/groups', created.id, created.name))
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
        <ToneCallout tone="destructive" title={t('alertCreateGroupFailed')}>
          {getErrorMessage(error, 'errCreatingGroupFailed')}
        </ToneCallout>
      )}

      <div className="flex flex-col items-end gap-4 sm:flex-row">
        <ToneField name="name" label={t('labelGroupName')} className="w-full flex-1">
          <ToneInput
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setError(null)
            }}
            placeholder={t('phGroupName')}
            required
          />
        </ToneField>
        <ToneButton type="submit" disabled={!name.trim()} loading={loading}>
          {!loading && <Plus strokeWidth={1.5} aria-hidden />}
          {loading ? t('btnCreatingGroup') : t('btnCreateGroup')}
        </ToneButton>
      </div>
    </form>
  )
}
