import { render } from '@testing-library/react'
import { App } from '@/App'
import { ThemeProvider } from '@/components/theme/theme-provider'
import { AuthProvider } from '@/providers/AuthProvider'
import { QueryProvider } from '@/providers/QueryProvider'

export const TEST_USER = {
  id: 1,
  username: 'alice',
  fullName: 'Alice Nguyen',
  createdAt: '2026-01-02T03:04:05.000Z',
}

export function renderAppAt(path: string) {
  window.history.pushState({}, '', path)

  return render(
    <ThemeProvider>
      <QueryProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </QueryProvider>
    </ThemeProvider>,
  )
}

export function jsonResponse<T>(data: T) {
  return { data } as never
}

export function authenticate() {
  window.localStorage.setItem('pipeline.accessToken', 'test-token')
}
