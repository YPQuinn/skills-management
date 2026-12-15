/*
 * Adapted from GAIA UI's GitHub Stars Button.
 * See ../THIRD_PARTY_NOTICES.md for attribution and license terms.
 */
import { Star } from 'lucide-react'
import { ToneButton } from '@/components/ui/button'

// A static outbound link: the production CSP blocks api.github.com, so the
// live star count is not fetched.
export function GitHubStarsButton({ repo, accessibleLabel }: { repo: string; accessibleLabel: string }) {
  return (
    <ToneButton
      variant="ghost"
      size="sm"
      aria-label={accessibleLabel}
      title={accessibleLabel}
      render={<a href={`https://github.com/${repo}`} target="_blank" rel="noopener noreferrer" />}
    >
      <Star strokeWidth={1.5} aria-hidden />
      GitHub
    </ToneButton>
  )
}
