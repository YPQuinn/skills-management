// The pieces every list and detail page shares, so the four sections look and
// behave alike: one header, one loading shape, one empty state, one search
// box, and one load-error alert that tells 404 from a failure.
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Alert, AlertTitle, AlertDescription } from '@appica/ui-react/alert'
import { buttonVariants } from '@appica/ui-react/button'
import { Input } from '@appica/ui-react/input'
import { Skeleton } from '@appica/ui-react/skeleton'
import { ArrowRight, Search } from '@appica/icons-react'
import type { DictionaryKey } from './locale-dictionary'
import { isNotFound } from './api'
import { useLocale } from './locale-context'

export function ListPageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <h1 className="text-2xl font-bold">{title}</h1>
      {children}
    </div>
  )
}

export function PageSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="space-y-2">
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-12 w-3/4" />
    </div>
  )
}

export function EmptyState({ title, action }: { title: string; action?: { to: string; label: string } }) {
  return (
    <div role="status" className="flex flex-col items-center gap-3 rounded-xl border border-dashed border-border px-6 py-10 text-center">
      <p className="text-sm text-foreground-muted">{title}</p>
      {action && (
        <Link to={action.to} className={buttonVariants({ variant: 'outline', size: 'sm' })}>
          {action.label}
          <ArrowRight data-icon="end" />
        </Link>
      )}
    </div>
  )
}

export function SearchInput({
  value,
  onChange,
  placeholder,
  label,
}: {
  value: string
  onChange: (value: string) => void
  placeholder: string
  label: string
}) {
  return (
    <Input
      className="w-full max-w-xs"
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onClear={() => onChange('')}
      clearable
      startSlot={<Search />}
      placeholder={placeholder}
      aria-label={label}
    />
  )
}

// A detail page that could not load: a missing resource says so plainly; any
// other failure keeps the generic title and the server's explanation.
export function DetailLoadError({
  error,
  back,
  notFoundKey,
  failedKey,
}: {
  error: unknown
  back: ReactNode
  notFoundKey: DictionaryKey
  failedKey: DictionaryKey
}) {
  const { t, getErrorMessage } = useLocale()
  const title = t(isNotFound(error) ? notFoundKey : failedKey)
  const message = getErrorMessage(error, 'unknownError')
  return (
    <div className="space-y-4">
      {back}
      <Alert variant="error">
        <AlertTitle>{title}</AlertTitle>
        {message !== title && <AlertDescription>{message}</AlertDescription>}
      </Alert>
    </div>
  )
}
