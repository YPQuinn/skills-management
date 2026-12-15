/*
 * Adapted from GAIA UI's GitHub Stars Button.
 * See ../THIRD_PARTY_NOTICES.md for attribution and license terms.
 */
import { buttonVariants } from '@appica/ui-react/button'
import { BrandGithub } from '@appica/icons-react'

// A static outbound link: the production CSP blocks api.github.com, so the
// live star count is not fetched.
export function GitHubStarsButton({ repo, accessibleLabel }: { repo: string; accessibleLabel: string }) {
  return (
    <a
      href={`https://github.com/${repo}`}
      target="_blank"
      rel="noopener noreferrer"
      className={buttonVariants({ variant: 'ghost', size: 'md' })}
      aria-label={accessibleLabel}
      title={accessibleLabel}
    >
      <BrandGithub data-icon="start" />
      GitHub
    </a>
  )
}
