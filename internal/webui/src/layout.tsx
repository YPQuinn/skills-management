import type { ReactNode } from 'react'
import { useLocation, Link } from 'react-router-dom'
import { CloudDownload, Folder, Layers, Target } from 'lucide-react'
import { ToneButton } from '@/components/ui/button'
import { useLocale } from './locale-context'
import type { DictionaryKey } from './locale-dictionary'
import { GitHubStarsButton } from './github-stars-button'
import { SettingsMenu } from './settings-menu'

const NAV_ITEMS: { section: string; label: DictionaryKey; Icon: typeof Layers }[] = [
  { section: 'skills', label: 'navSkills', Icon: Layers },
  { section: 'sources', label: 'navSources', Icon: CloudDownload },
  { section: 'groups', label: 'navGroups', Icon: Folder },
  { section: 'targets', label: 'navTargets', Icon: Target },
]

export function Layout({ children }: { children: ReactNode }) {
  const { t } = useLocale()
  const currentSection = useLocation().pathname.split('/')[1] || 'skills'

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--tone-bg)] text-[var(--tone-ink)]">
      <header className="tone-glass-bar sticky top-0 z-20 flex items-center justify-between gap-4 border-b px-6 py-2.5">
        <div className="flex shrink-0 items-center gap-2 text-[length:var(--tone-text-base)] font-semibold">
          <img src="/favicon.svg?v=2" alt="" aria-hidden width={24} height={24} className="size-6 shrink-0" />
          <span>{t('appTitle')}</span>
        </div>

        <nav
          aria-label={t('ariaMainNavigation')}
          className="min-w-0 flex-1 md:absolute md:left-1/2 md:flex-initial md:-translate-x-1/2"
        >
          <ul className="tone-no-scrollbar flex items-center gap-1 max-md:overflow-x-auto max-md:overflow-y-hidden [&>li]:shrink-0 [&_a]:whitespace-nowrap">
            {NAV_ITEMS.map(({ section, label, Icon }) => (
              <li key={section}>
                <ToneButton
                  variant="ghost"
                  size="sm"
                  className="aria-[current=page]:bg-[var(--tone-bg-active)] aria-[current=page]:text-[var(--tone-ink)]"
                  render={<Link to={`/${section}`} aria-current={currentSection === section ? 'page' : undefined} />}
                >
                  <Icon strokeWidth={1.5} aria-hidden />
                  {t(label)}
                </ToneButton>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex shrink-0 items-center gap-1">
          <GitHubStarsButton repo="YPQuinn/skills-management" accessibleLabel={t('ariaGitHubStar')} />
          <SettingsMenu />
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 p-8">{children}</main>
    </div>
  )
}
