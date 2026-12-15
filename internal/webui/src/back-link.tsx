import { Link, useLocation } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { ToneButton } from '@/components/ui/button'
import type { ListLinkState } from './use-list-params'

// The way back from a detail page to its list, returning to the search,
// filter, and page the list was left on.
export function BackLink({ to, label }: { to: string; label: string }) {
  const state = useLocation().state as ListLinkState | null
  return (
    <ToneButton variant="ghost" size="sm" className="-ml-2 self-start" render={<Link to={`${to}${state?.back ?? ''}`} />}>
      <ChevronLeft strokeWidth={1.5} aria-hidden />
      {label}
    </ToneButton>
  )
}
