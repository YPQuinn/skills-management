// Theme and language choices, shared by the app header and the Setup page.
import { Languages, Monitor, Moon, Settings, Sun } from 'lucide-react'
import { ToneButton } from '@/components/ui/button'
import { ToneDropdownMenu } from '@/components/ui/dropdown-menu'
import { useLocale } from './locale-context'
import { useTheme, type Theme } from './theme-context'
import type { Locale } from './locale-dictionary'

const ICON = { size: 14, strokeWidth: 1.5 } as const

export function SettingsMenu() {
  const { setTheme, theme } = useTheme()
  const { locale, setLocale, t } = useLocale()
  return (
    <ToneDropdownMenu
      align="end"
      mobileTitle={t('ariaSettings')}
      trigger={
        <ToneButton variant="ghost" size="icon-sm" aria-label={t('ariaSettings')}>
          <Settings strokeWidth={1.5} />
        </ToneButton>
      }
      items={[
        {
          type: 'radio-group',
          id: 'theme',
          label: t('ariaTheme'),
          value: theme,
          onValueChange: (value) => setTheme(value as Theme),
          options: [
            { value: 'system', label: t('themeSystem'), icon: <Monitor {...ICON} /> },
            { value: 'light', label: t('themeLight'), icon: <Sun {...ICON} /> },
            { value: 'dark', label: t('themeDark'), icon: <Moon {...ICON} /> },
          ],
        },
        { type: 'separator', id: 'settings-separator' },
        {
          type: 'radio-group',
          id: 'language',
          label: t('ariaLanguage'),
          value: locale,
          onValueChange: (value) => setLocale(value as Locale),
          options: [
            { value: 'en', label: t('langEn'), icon: <Languages {...ICON} /> },
            { value: 'zh-CN', label: t('langZhCN'), icon: <Languages {...ICON} /> },
          ],
        },
      ]}
    />
  )
}
