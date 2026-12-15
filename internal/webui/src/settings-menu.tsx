// Theme and language choices, shared by the app header and the Setup page.
import { Button } from '@appica/ui-react/button'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroupLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
} from '@appica/ui-react/dropdown-menu'
import { useTheme } from '@appica/ui-react/hooks/use-theme'
import { Settings, DeviceDesktop, Sun, Moon, Language } from '@appica/icons-react'
import { useLocale } from './locale-context'
import type { Locale } from './locale-dictionary'

type ThemeChoice = 'system' | 'light' | 'dark'

export function SettingsMenu() {
  const { setTheme, theme, mounted } = useTheme()
  const { locale, setLocale, t } = useLocale()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="ghost"
            size="icon-md"
            className="rounded-xl"
            aria-label={t('ariaSettings')}
          >
            <Settings />
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuRadioGroup
          value={mounted ? (theme ?? 'system') : 'system'}
          onValueChange={(val) => setTheme(val as ThemeChoice)}
        >
          <DropdownMenuGroupLabel>{t('ariaTheme')}</DropdownMenuGroupLabel>
          <DropdownMenuRadioItem value="system">
            <DeviceDesktop data-icon="start" />
            {t('themeSystem')}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="light">
            <Sun data-icon="start" />
            {t('themeLight')}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark">
            <Moon data-icon="start" />
            {t('themeDark')}
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>

        <DropdownMenuSeparator />

        <DropdownMenuRadioGroup
          value={locale}
          onValueChange={(val) => setLocale(val as Locale)}
        >
          <DropdownMenuGroupLabel>{t('ariaLanguage')}</DropdownMenuGroupLabel>
          <DropdownMenuRadioItem value="en">
            <Language data-icon="start" />
            {t('langEn')}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="zh-CN">
            <Language data-icon="start" />
            {t('langZhCN')}
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
