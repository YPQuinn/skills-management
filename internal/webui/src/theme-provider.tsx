import { useEffect, useMemo, useSyncExternalStore } from 'react'
import { ThemeContext, type Theme } from './theme-context'
import { useLocalStorage } from './use-local-storage'

const DARK_QUERY = '(prefers-color-scheme: dark)'

const parseTheme = (raw: string | null): Theme => (raw === 'light' || raw === 'dark' ? raw : 'system')

function darkQuery(): MediaQueryList | null {
  return typeof window.matchMedia === 'function' ? window.matchMedia(DARK_QUERY) : null
}

function subscribeSystemTheme(onChange: () => void) {
  const query = darkQuery()
  query?.addEventListener('change', onChange)
  return () => query?.removeEventListener('change', onChange)
}

const systemPrefersDark = () => darkQuery()?.matches ?? false

// Mirrors the no-flash script in index.html: <html> class, color-scheme, and data-tone-mode.
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useLocalStorage('theme', parseTheme)
  const systemDark = useSyncExternalStore(subscribeSystemTheme, systemPrefersDark)
  const resolvedTheme = theme === 'system' ? (systemDark ? 'dark' : 'light') : theme

  useEffect(() => {
    const root = document.documentElement
    root.classList.remove('light', 'dark')
    root.classList.add(resolvedTheme)
    root.style.colorScheme = resolvedTheme
    root.setAttribute('data-tone-mode', resolvedTheme)
  }, [resolvedTheme])

  const value = useMemo(() => ({ theme, resolvedTheme, setTheme }), [theme, resolvedTheme, setTheme])
  return <ThemeContext value={value}>{children}</ThemeContext>
}
