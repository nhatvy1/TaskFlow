import { useSyncExternalStore } from 'react'
import { IconButton } from '@/components/ui/icon-button'
import { setTheme, type Theme } from '@/lib/theme'

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange)

  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class'],
  })

  return () => {
    observer.disconnect()
  }
}

function getSnapshot(): Theme {
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light'
}

function getServerSnapshot(): Theme {
  return 'light'
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
  const next: Theme = theme === 'dark' ? 'light' : 'dark'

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
