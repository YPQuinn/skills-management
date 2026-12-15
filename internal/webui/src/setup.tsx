import { useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { CircleX, Database, DatabaseBackup } from 'lucide-react'
import { ToneButton } from '@/components/ui/button'
import { ToneCallout } from '@/components/ui/callout'
import { ToneField } from '@/components/ui/field'
import { ToneInput } from '@/components/ui/input'
import { useLocale } from './locale-context'
import { ApiError } from './locale-dictionary'
import { requestJSON } from './api'
import { SettingsMenu } from './settings-menu'
import { SetupRecoverySummary, type StoreRecovery } from './setup-recovery-summary'

type BootstrapState = 'uninitialized' | 'state_missing' | 'invalid' | 'ready'

export interface StatusResponse {
  state: BootstrapState
  message?: string
}

function postSetup<T>(body: Record<string, unknown>): Promise<T> {
  return requestJSON('/api/v1/setup', { method: 'POST', body }, 'errSetupFailed')
}

// Every Setup view sits on one centered page with theme and language at hand.
function SetupPage({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center bg-[var(--tone-bg)] p-4 text-[var(--tone-ink)]">
      <div className="absolute top-3 right-4">
        <SettingsMenu />
      </div>
      {children}
    </div>
  )
}

const ICON_INK = {
  primary: 'text-[var(--tone-ink)]',
  warning: 'text-[var(--tone-warning-ink)]',
  error: 'text-[var(--tone-danger-ink)]',
}

// One view per Setup state: what the state is, what it means, what to do.
function SetupView({
  icon: Icon,
  tone,
  title,
  description,
  children,
}: {
  icon: typeof Database
  tone: keyof typeof ICON_INK
  title: string
  description?: string
  children: ReactNode
}) {
  return (
    <SetupPage>
      <div className="w-full max-w-md space-y-5">
        <div className={`flex gap-3 ${description ? 'items-start' : 'items-center'}`}>
          <span
            aria-hidden
            className={`flex size-10 shrink-0 items-center justify-center rounded-[var(--tone-radius-md)] bg-[var(--tone-bg-subtle)] ${ICON_INK[tone]}`}
          >
            <Icon size={18} strokeWidth={1.5} />
          </span>
          <div className="min-w-0 space-y-1">
            <h1 className="text-[length:var(--tone-text-xl)] font-semibold">{title}</h1>
            {description && (
              <p className="text-[length:var(--tone-text-caption)] text-[var(--tone-ink-muted)]">{description}</p>
            )}
          </div>
        </div>
        {children}
      </div>
    </SetupPage>
  )
}

export function Setup({ status, onReady }: { status: StatusResponse; onReady: () => void }) {
  const navigate = useNavigate()
  const { t, getErrorMessage } = useLocale()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<unknown | null>(null)
  const [storePath, setStorePath] = useState('')
  const [recovery, setRecovery] = useState<StoreRecovery | null>(null)

  const finishReady = () => {
    onReady()
    navigate('/skills', { replace: true })
  }

  const handleRecover = async () => {
    setLoading(true)
    setError(null)
    try {
      // The summary stays up until the user moves on, so the app status is
      // marked ready now and the summary renders ahead of any status view.
      setRecovery(await postSetup<StoreRecovery>({ recover_store: true }))
      onReady()
    } catch (err: unknown) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }

  if (recovery !== null) {
    return (
      <SetupPage>
        <SetupRecoverySummary recovery={recovery} onContinue={() => navigate('/skills', { replace: true })} />
      </SetupPage>
    )
  }

  if (status.state === 'invalid') {
    return (
      <SetupView icon={CircleX} tone="error" title={t('stateInvalidTitle')} description={status.message || t('defaultStateErrorMsg')}>
        <p className="text-[length:var(--tone-text-caption)] text-[var(--tone-ink-secondary)]">{t('stateErrorHelpText')}</p>
      </SetupView>
    )
  }

  if (status.state === 'state_missing') {
    return (
      <SetupView icon={DatabaseBackup} tone="warning" title={t('stateMissingTitle')} description={t('recoverStoreHelp')}>
        {status.message && (
          <code className="block break-all rounded-[var(--tone-radius-md)] bg-[var(--tone-bg-subtle)] px-3 py-2 font-mono text-[length:var(--tone-text-sm)] text-[var(--tone-ink-secondary)]">
            {status.message}
          </code>
        )}
        <p className="text-[length:var(--tone-text-caption)] text-[var(--tone-ink-secondary)]">{t('recoverStoreUnrecoverable')}</p>
        {error !== null && (
          <ToneCallout tone="destructive" title={t('alertSetupError')}>
            {getErrorMessage(error, 'errRecoverFailed')}
          </ToneCallout>
        )}
        <ToneButton className="w-full" loading={loading} onClick={() => void handleRecover()}>
          {loading ? t('btnRecoveringStore') : t('btnRecoverStore')}
        </ToneButton>
      </SetupView>
    )
  }

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmedPath = storePath.trim()
    if (trimmedPath !== '' && !trimmedPath.startsWith('/')) {
      setError(new ApiError(undefined, 'errAbsoluteMatch'))
      return
    }
    setLoading(true)
    setError(null)
    try {
      await postSetup<StatusResponse>({ store_path: trimmedPath })
      finishReady()
    } catch (err: unknown) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <SetupView icon={Database} tone="primary" title={t('welcomeTitle')}>
      {error !== null && (
        <ToneCallout tone="destructive" title={t('alertSetupError')}>
          {getErrorMessage(error, 'errSetupFailed')}
        </ToneCallout>
      )}
      <form onSubmit={handleSetup} className="space-y-4">
        <ToneField name="storePath" label={t('storePathLabel')}>
          <ToneInput
            value={storePath}
            onChange={(e) => {
              setStorePath(e.target.value)
              setError(null)
            }}
            placeholder={t('storePathPlaceholder')}
          />
        </ToneField>
        <ToneButton type="submit" loading={loading} className="w-full">
          {loading ? t('btnInitializing') : t('btnInitialize')}
        </ToneButton>
      </form>
    </SetupView>
  )
}

export default Setup
