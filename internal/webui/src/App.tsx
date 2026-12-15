import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { Routes, Route, Outlet, useNavigate, useLocation } from 'react-router-dom'
import { ToneButton } from '@/components/ui/button'
import { ToneCallout } from '@/components/ui/callout'
import { ToneSpinner } from '@/components/ui/spinner'
import { ToneToaster } from '@/components/ui/toaster'
import { ToneTooltipProvider } from '@/components/ui/tooltip'
import { TonePageHeader } from '@/components/tone/page-header'
import { Layout } from './layout'
import { BackLink } from './back-link'
import { useLocale } from './locale-context'
import { LocaleProvider } from './locale-provider'
import type { DictionaryKey } from './locale-dictionary'
import type { StatusResponse } from './setup'
import { NotifySuccessBridge } from './notify-success-bridge'
import { isAbortError, requestJSON } from './api'

const SkillsPages = lazy(() => import('./skills'))
const SourcesPages = lazy(() => import('./sources'))
const GroupsPages = lazy(() => import('./groups'))
const TargetsPages = lazy(() => import('./targets'))
const Setup = lazy(() => import('./setup'))

function FullPageSpinner({ label }: { label: string }) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-[var(--tone-bg)] p-4">
      <ToneSpinner size="lg" aria-label={label} />
    </div>
  )
}

function LazySection({ fallbackKey, children }: { fallbackKey: DictionaryKey; children: ReactNode }) {
  const { t } = useLocale()
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-16">
          <ToneSpinner size="lg" aria-label={t(fallbackKey)} />
        </div>
      }
    >
      {children}
    </Suspense>
  )
}

function NotFound() {
  const { t } = useLocale()
  return (
    <TonePageHeader
      breadcrumb={<BackLink to="/skills" label={t('linkAllSkills')} />}
      title={t('notFound')}
      bordered={false}
    />
  )
}

function needsSetup(state: StatusResponse['state']): boolean {
  return state === 'uninitialized' || state === 'state_missing' || state === 'invalid'
}

function AppRoutes() {
  const navigate = useNavigate()
  const location = useLocation()
  const { t, getErrorMessage } = useLocale()
  const [status, setStatus] = useState<StatusResponse | null>(null)
  const [fetchError, setFetchError] = useState<unknown | null>(null)
  const [attempt, setAttempt] = useState(0)
  // The status check runs once per attempt and redirects relative to the
  // path the app opened on; later navigation must not re-run it.
  const entryPath = useRef(location.pathname)
  const navigateRef = useRef(navigate)

  useEffect(() => {
    const controller = new AbortController()
    setFetchError(null)
    requestJSON<StatusResponse>('/api/v1/status', { signal: controller.signal })
      .then((data) => {
        setStatus(data)
        if (needsSetup(data.state)) {
          navigateRef.current('/setup', { replace: true })
        } else if (entryPath.current === '/' || entryPath.current === '/setup') {
          navigateRef.current('/skills', { replace: true })
        }
      })
      .catch((err: unknown) => {
        if (isAbortError(err)) return
        console.error(err)
        setFetchError(err)
      })
    return () => controller.abort()
  }, [attempt])

  if (fetchError !== null) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center bg-[var(--tone-bg)] p-4">
        <ToneCallout
          tone="destructive"
          className="w-full max-w-md"
          title={t('alertServerError')}
          action={
            <ToneButton variant="secondary" size="sm" onClick={() => setAttempt((n) => n + 1)}>
              {t('btnRetry')}
            </ToneButton>
          }
        >
          {t('failedFetchStatus', { error: getErrorMessage(fetchError, 'errServerResponded') })}
        </ToneCallout>
      </div>
    )
  }

  if (!status) return <FullPageSpinner label={t('ariaCheckingStatus')} />

  return (
    <Routes>
      <Route
        path="/setup"
        element={
          <Suspense fallback={<FullPageSpinner label={t('ariaCheckingStatus')} />}>
            <Setup status={status} onReady={() => setStatus({ state: 'ready' })} />
          </Suspense>
        }
      />
      {/* One Layout for every section, so switching sections keeps the shell mounted. */}
      <Route element={<Layout><Outlet /></Layout>}>
        <Route path="/skills/*" element={<LazySection fallbackKey="ariaLoadingSkills"><SkillsPages /></LazySection>} />
        <Route path="/sources/*" element={<LazySection fallbackKey="ariaLoadingSources"><SourcesPages /></LazySection>} />
        <Route path="/groups/*" element={<LazySection fallbackKey="ariaLoadingGroups"><GroupsPages /></LazySection>} />
        <Route path="/targets/*" element={<LazySection fallbackKey="ariaLoadingTargets"><TargetsPages /></LazySection>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  return (
    <LocaleProvider>
      <ToneTooltipProvider>
        <NotifySuccessBridge>
          <AppRoutes />
        </NotifySuccessBridge>
        <ToneToaster />
      </ToneTooltipProvider>
    </LocaleProvider>
  )
}
