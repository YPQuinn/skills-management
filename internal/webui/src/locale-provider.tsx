import { useCallback, useEffect, useMemo } from 'react'
import { useLocalStorage } from '@appica/ui-react/hooks/use-local-storage'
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

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocale] = useLocalStorage<Locale>('locale', getInitialLocale(), {
    serializer: (v) => v,
    deserializer: (v) => (v === 'zh-CN' ? 'zh-CN' : 'en'),
  })

  useEffect(() => {
    document.documentElement.lang = locale
    document.title = locale === 'zh-CN' ? '技能管理器' : 'Skill Manager'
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
      getErrorMessage: (err: unknown, fallbackKey?: DictionaryKey) => getErrMsg(err, t, fallbackKey),
    }),
    [locale, setLocale, t],
  )

  return (
    <LocaleContext.Provider value={value}>
      {children}
    </LocaleContext.Provider>
  )
}
