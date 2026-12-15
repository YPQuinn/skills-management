import { useCallback, useEffect, useMemo } from 'react'
import { useLocalStorage } from './use-local-storage'
import {
  translate,
  getInitialLocale,
  formatLocaleTime,
  formatRelativeTime as formatRelativeTimeValue,
  getErrorMessage as getErrMsg,
  type Locale,
  type DictionaryKey,
} from './locale-dictionary'
import { LocaleContext } from './locale-context'
import { ToneLocaleContext } from '@/lib/tone-runtime'

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocale] = useLocalStorage<Locale>('locale', getInitialLocale)

  useEffect(() => {
    document.documentElement.lang = locale
    document.title = translate(locale, 'appTitle')
  }, [locale])

  const t = useCallback(
    (key: DictionaryKey, params?: Record<string, string | number>) => translate(locale, key, params),
    [locale],
  )

  const value = useMemo(
    () => ({
      locale,
      setLocale,
      t,
      formatTime: (value?: string) => formatLocaleTime(locale, value),
      formatRelativeTime: (value?: string) => formatRelativeTimeValue(locale, value),
      getErrorMessage: (err: unknown, fallbackKey?: DictionaryKey) => getErrMsg(err, locale, fallbackKey),
    }),
    [locale, setLocale, t],
  )

  return (
    <LocaleContext.Provider value={value}>
      <ToneLocaleContext value={locale === 'zh-CN' ? 'zh' : 'en'}>{children}</ToneLocaleContext>
    </LocaleContext.Provider>
  )
}
