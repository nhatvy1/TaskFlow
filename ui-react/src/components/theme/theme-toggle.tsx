import { IconButton } from '@/components/ui/icon-button'
import { useTheme } from '@/hooks/useTheme'

export function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  const next = theme === 'dark' ? 'light' : 'dark'

  return (
    <IconButton
      label={`Switch to ${next} theme`}
      aria-pressed={theme === 'dark'}
      onClick={() => {
        setTheme(next)
      }}
    >
      <span aria-hidden='true'>{theme === 'dark' ? '☀' : '☾'}</span>
    </IconButton>
  )
}
