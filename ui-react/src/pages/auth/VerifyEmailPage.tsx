import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router-dom'
import { Callout } from '@/components/ui/callout'
import { useAuth } from '@/providers/AuthProvider'

export function VerifyEmailPage() {
  const { t } = useTranslation('auth')
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')

  return (
    <div>
      <h1 className='font-display text-[1.5rem] font-semibold leading-tight tracking-[-0.025em] text-text'>
        {t('verifyEmail.title')}
      </h1>
      <p className='mt-1 text-sm leading-6 text-text-muted'>
        {t('verifyEmail.subtitle')}
      </p>

      <div className='mt-5'>
        {token ? (
          <Callout tone='warning' title={t('verifyEmail.unavailableTitle')}>
            {t('verifyEmail.unavailableBody')}
          </Callout>
        ) : (
          <Callout tone='danger' title={t('verifyEmail.invalidTitle')}>
            {t('verifyEmail.invalidBody')}
          </Callout>
        )}
      </div>

      <div className='mt-6 flex flex-col gap-2'>
        {user ? (
          <Link
            to='/workspaces'
            className='inline-flex h-10 items-center justify-center rounded-xl bg-accent px-4 text-sm font-semibold text-white transition hover:bg-accent-hover dark:text-canvas'
          >
            {t('actions.openWorkspaces')}
          </Link>
        ) : (
          <Link
            to='/login'
            className='inline-flex h-10 items-center justify-center rounded-xl bg-accent px-4 text-sm font-semibold text-white transition hover:bg-accent-hover dark:text-canvas'
          >
            {t('verifyEmail.goToSignIn')}
          </Link>
        )}
        <Link
          to='/'
          className='inline-flex h-10 items-center justify-center rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-text transition hover:bg-surface-sunken'
        >
          {t('actions.backToHome')}
        </Link>
      </div>
    </div>
  )
}
