import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { BrandMarkScene } from '@/components/marketing/brand-mark-scene'
import { useAuth } from '@/providers/AuthProvider'

export function NotFoundPage() {
  const { t } = useTranslation('settings')
  const { user } = useAuth()

  return (
    <main className='flex min-h-screen items-center justify-center bg-canvas px-4 py-12'>
      <div className='w-full max-w-md rounded-[16px] border border-border bg-surface p-8 text-center shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-10'>
        <div className='relative mx-auto mb-2 h-32 w-32'>
          <BrandMarkScene className='h-full w-full' />
        </div>
        <p className='mt-2 text-[13px] font-medium text-accent'>404</p>
        <h1 className='mt-1.5 text-[28px] font-medium leading-8 tracking-[-0.025em] text-text'>
          {t('notFoundPage.title')}
        </h1>
        <p className='mx-auto mt-2.5 max-w-sm text-sm leading-6 text-text-muted'>
          {t('notFoundPage.description')}
        </p>
        <div className='mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center'>
          <Link
            to='/'
            className='inline-flex h-9 items-center justify-center rounded-[10px] border border-border bg-surface px-3.5 text-[13px] font-medium text-text shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'
          >
            {t('actions.backToHome')}
          </Link>
          {user ? (
            <Link
              to='/workspaces'
              className='inline-flex h-9 items-center justify-center rounded-[10px] bg-accent px-3.5 text-[13px] font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 dark:text-[#07172b]'
            >
              {t('actions.openWorkspaces')}
            </Link>
          ) : (
            <Link
              to='/login'
              className='inline-flex h-9 items-center justify-center rounded-[10px] bg-accent px-3.5 text-[13px] font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 dark:text-[#07172b]'
            >
              {t('actions.signIn')}
            </Link>
          )}
        </div>
      </div>
    </main>
  )
}
