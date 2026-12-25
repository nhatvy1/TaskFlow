import { useTranslation } from 'react-i18next'
import { IconButton } from '@/components/ui/icon-button'
import { MoonIcon, SunIcon } from '@/components/ui/icons'
import { useTheme } from '@/hooks/useTheme'

export function ThemeToggle() {
  const { t } = useTranslation()
  const { theme, setTheme } = useTheme()
  const next = theme === 'dark' ? 'light' : 'dark'

  return (
    <IconButton
      label={
        next === 'light' ? t('theme.switchToLight') : t('theme.switchToDark')
      }
      aria-pressed={theme === 'dark'}
      className='h-9 w-9 border border-border bg-surface shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:bg-surface-sunken'
      onClick={() => {
        setTheme(next)
      }}
    >
      {theme === 'dark' ? (
        <SunIcon className='h-4 w-4' />
      ) : (
        <MoonIcon className='h-4 w-4' />
      )}
    </IconButton>
  )
}
