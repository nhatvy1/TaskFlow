import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { PageLoader } from '@/components/ui/page-loader'
import { useAuth } from '@/providers/AuthProvider'

export function RequireAuth({ children }: { children: ReactNode }) {
  const { user, isReady } = useAuth()
  const location = useLocation()

  if (!isReady) {
    return (
      <main className='flex min-h-screen items-center justify-center bg-canvas'>
        <PageLoader label='Loading your workspace' />
      </main>
    )
  }

  if (!user) {
    const next = `${location.pathname}${location.search}`
    return (
      <Navigate
        to={`/login?next=${encodeURIComponent(next)}`}
        replace
        state={{ from: location }}
      />
    )
  }

  return <>{children}</>
}
