import { lazy, Suspense, useEffect, useRef, useState, type ReactNode } from 'react'
import { Routes, Route, Link, Outlet, useNavigate, useLocation } from 'react-router-dom'
import { Alert, AlertTitle, AlertDescription, AlertAction } from '@appica/ui-react/alert'
import { Button } from '@appica/ui-react/button'
import { Spinner } from '@appica/ui-react/spinner'
import { ArrowLeft } from '@appica/icons-react'
import { Layout } from './layout'
import { useLocale } from './locale-context'
import { LocaleProvider } from './locale-provider'
import type { DictionaryKey } from './locale-dictionary'
import type { StatusResponse } from './setup'
import { ToastProvider, Toaster } from '@appica/ui-react/toast'
import { TooltipProvider } from '@appica/ui-react/tooltip'
import { NotifySuccessBridge } from './notify-success-bridge'
import { isAbortError, requestJSON } from './api'

const SkillsPages = lazy(() => import('./skills'))
const SourcesPages = lazy(() => import('./sources'))
const GroupsPages = lazy(() => import('./groups'))
const TargetsPages = lazy(() => import('./targets'))
const Setup = lazy(() => import('./setup'))

function FullPageSpinner({ label }: { label: string }) {
  return (
    <div className="min-h-dvh flex flex-col items-center justify-center p-4 bg-background text-foreground">
      <Spinner className="text-3xl text-foreground-muted" aria-label={label} />
    </div>
  )
}

function LazySection({ fallbackKey, children }: { fallbackKey: DictionaryKey; children: ReactNode }) {
  const { t } = useLocale()
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-16">
          <Spinner className="text-3xl text-foreground-muted" aria-label={t(fallbackKey)} />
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
    <div className="space-y-3">
      <h1 className="text-2xl font-bold">{t('notFound')}</h1>
      <Link
        to="/skills"
        className="inline-flex items-center gap-1 text-sm text-foreground-muted underline decoration-border underline-offset-2 hover:decoration-foreground"
      >
        <ArrowLeft className="size-4" />
        {t('linkAllSkills')}
      </Link>
    </div>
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
      <div className="min-h-dvh flex flex-col items-center justify-center p-4 bg-background text-foreground">
        <div className="w-full max-w-md">
          <Alert variant="error">
            <AlertTitle>{t('alertServerError')}</AlertTitle>
            <AlertDescription>{t('failedFetchStatus', { error: getErrorMessage(fetchError, 'errServerResponded') })}</AlertDescription>
            <AlertAction>
              <Button variant="outline" size="sm" onClick={() => setAttempt((n) => n + 1)}>
                {t('btnRetry')}
              </Button>
            </AlertAction>
          </Alert>
        </div>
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
      <TooltipProvider>
        <ToastProvider>
          <NotifySuccessBridge>
            <AppRoutes />
          </NotifySuccessBridge>
          <Toaster />
        </ToastProvider>
      </TooltipProvider>
    </LocaleProvider>
  )
}
