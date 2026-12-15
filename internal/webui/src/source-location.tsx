import { GitBranch, Monitor } from 'lucide-react'
import type { SourceSummary } from './source-api'

type SourceLocationProvider = 'github' | 'gitlab' | 'git'


// Lucide ships no brand marks, so the two hosts keep their monochrome glyphs inline.
const BRAND_PATHS: Record<'github' | 'gitlab', string> = {
  github:
    'M12 0c6.63 0 12 5.276 12 11.79-.001 5.067-3.29 9.567-8.175 11.187-.6.118-.825-.25-.825-.56 0-.398.015-1.665.015-3.242 0-1.105-.375-1.813-.81-2.181 2.67-.295 5.475-1.297 5.475-5.822 0-1.297-.465-2.344-1.23-3.169.12-.295.54-1.503-.12-3.125 0 0-1.005-.324-3.3 1.209a11.32 11.32 0 00-3-.398c-1.02 0-2.04.133-3 .398-2.295-1.518-3.3-1.209-3.3-1.209-.66 1.622-.24 2.83-.12 3.125-.765.825-1.23 1.887-1.23 3.169 0 4.51 2.79 5.527 5.46 5.822-.345.294-.66.81-.765 1.577-.69.31-2.415.81-3.495-.973-.225-.354-.9-1.223-1.845-1.209-1.005.015-.405.56.015.781.51.28 1.095 1.327 1.23 1.666.24.663 1.02 1.93 4.035 1.385 0 .988.015 1.916.015 2.196 0 .31-.225.664-.825.56C3.303 21.374-.003 16.867 0 11.791 0 5.276 5.37 0 12 0z',
  gitlab:
    'm23.6 9.593-.034-.086L20.3.98a.85.85 0 0 0-.336-.405.875.875 0 0 0-1 .054.875.875 0 0 0-.29.44l-2.205 6.748H7.538L5.332 1.069a.857.857 0 0 0-.29-.441.875.875 0 0 0-1-.054.859.859 0 0 0-.336.405L.433 9.502l-.032.086a6.066 6.066 0 0 0 2.012 7.01l.011.009.03.021 4.976 3.727 2.462 1.863 1.5 1.132a1.009 1.009 0 0 0 1.22 0l1.499-1.132 2.462-1.863 5.006-3.749.012-.01a6.068 6.068 0 0 0 2.01-7.003z',
}

// sourceLocationProvider labels a Git location by its exact, case-insensitive
// host. It parses the two location forms Source registration accepts — URLs
// with a scheme (https://, http://, ssh://, …) and scp-like identities
// (git@host:path) — so look-alike hosts (github.com.evil) and paths that only
// mention a host name (example.com/gitlab/repo) are never mislabelled.
function sourceLocationProvider(location: string): SourceLocationProvider {
  const trimmed = location.trim()
  let host: string | null = null
  if (trimmed.includes('://')) {
    try {
      host = new URL(trimmed).hostname
    } catch {
      host = null
    }
  } else {
    const at = trimmed.indexOf('@')
    const colon = trimmed.indexOf(':')
    if (at >= 0 && colon > at) host = trimmed.slice(at + 1, colon)
  }
  if (host === null) return 'git'
  const lower = host.toLowerCase()
  if (lower === 'github.com') return 'github'
  if (lower === 'gitlab.com') return 'gitlab'
  return 'git'
}

export function SourceLocationIcon({
  source,
  className = 'mt-px size-4 shrink-0 text-[var(--tone-ink-muted)]',
}: {
  source: Pick<SourceSummary, 'kind' | 'location'>
  className?: string
}) {
  if (source.kind === 'local') {
    return <Monitor className={className} strokeWidth={1.5} aria-hidden data-source-provider="local" />
  }
  const provider = sourceLocationProvider(source.location)
  if (provider === 'git') {
    return <GitBranch className={className} strokeWidth={1.5} aria-hidden data-source-provider="git" />
  }
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true" data-source-provider={provider}>
      <path d={BRAND_PATHS[provider]} />
    </svg>
  )
}
