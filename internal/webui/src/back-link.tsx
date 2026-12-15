import { Link, useLocation } from 'react-router-dom'
import { buttonVariants } from '@appica/ui-react/button'
import { ChevronLeft } from '@appica/icons-react'
import type { ListLinkState } from './use-list-params'

// The way back from a detail page to its list, returning to the search,
// filter, and page the list was left on.
export function BackLink({ to, label }: { to: string; label: string }) {
  const state = useLocation().state as ListLinkState | null
  return (
    <Link to={`${to}${state?.back ?? ''}`} className={`${buttonVariants({ variant: 'ghost', size: 'sm' })} -ml-2`}>
      <ChevronLeft data-icon="start" />
      {label}
    </Link>
  )
}
