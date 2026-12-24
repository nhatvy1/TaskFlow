import { useLayoutEffect, type ReactNode } from 'react'
import { applyTheme, getPreferredTheme, THEME_STORAGE_KEY } from '@/lib/theme'

export function ThemeProvider({ children }: { children: ReactNode }) {
  useLayoutEffect(() => {
    applyTheme(getPreferredTheme())

    const media = window.matchMedia('(prefers-color-scheme: dark)')

    const handleChange = () => {
      if (!window.localStorage.getItem(THEME_STORAGE_KEY)) {
        applyTheme(media.matches ? 'dark' : 'light')
      }
    }

    media.addEventListener('change', handleChange)

    return () => {
      media.removeEventListener('change', handleChange)
    }
  }, [])

  return <>{children}</>
}
