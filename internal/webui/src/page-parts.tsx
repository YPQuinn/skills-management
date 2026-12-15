// The pieces every list and detail page shares, so the four sections look and
// behave alike: one header, one loading shape, one empty state, one search
// box, and one load-error callout that tells 404 from a failure.
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Search } from 'lucide-react'
import { ToneButton } from '@/components/ui/button'
import { ToneCallout } from '@/components/ui/callout'
import { ToneEmptyState } from '@/components/ui/empty-state'
import { ToneInput } from '@/components/ui/input'
import { ToneSkeleton } from '@/components/ui/skeleton'
import { TonePageHeader } from '@/components/tone/page-header'
import type { DictionaryKey } from './locale-dictionary'
import { isNotFound } from './api'
import { useLocale } from './locale-context'

export function ListPageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return <TonePageHeader title={title} actions={children} bordered={false} />
}

export function PageSkeleton({ label }: { label: string }) {
  return (
    <div role="status" aria-label={label} className="space-y-2">
      <ToneSkeleton className="h-12 w-full" />
      <ToneSkeleton className="h-12 w-full" />
      <ToneSkeleton className="h-12 w-full" />
      <ToneSkeleton className="h-12 w-3/4" />
    </div>
  )
}

export function EmptyState({ title, action }: { title: string; action?: { to: string; label: string } }) {
  return (
    <ToneEmptyState
      role="status"
      compact
      title={title}
      action={
        action && (
          <ToneButton variant="secondary" size="sm" render={<Link to={action.to} />}>
            {action.label}
            <ArrowRight strokeWidth={1.5} aria-hidden />
          </ToneButton>
        )
      }
    />
  )
}

export function SearchInput({
  value,
  onChange,
  placeholder,
  label,
  wrapperClassName = 'max-w-xs',
}: {
  value: string
  onChange: (value: string) => void
  placeholder: string
  label: string
  wrapperClassName?: string
}) {
  return (
    <ToneInput
      wrapperClassName={wrapperClassName}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onClear={() => onChange('')}
      clearable
      leadingIcon={<Search size={14} strokeWidth={1.5} />}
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
      <ToneCallout tone="destructive" title={title}>
        {message !== title ? message : null}
      </ToneCallout>
    </div>
  )
}
