import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router-dom'
import { Callout } from '@/components/ui/callout'

export function ResetPasswordPage() {
  const { t } = useTranslation('auth')
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')

  return (
    <div>
      <h1 className='font-display text-[1.5rem] font-semibold leading-tight tracking-[-0.025em] text-text'>
        {t('resetPassword.title')}
      </h1>
      <p className='mt-1 text-sm leading-6 text-text-muted'>
        {t('resetPassword.subtitle')}
      </p>

      <div className='mt-5'>
        {token ? (
          <Callout tone='warning' title={t('resetPassword.unavailableTitle')}>
            {t('resetPassword.unavailableBody')}
          </Callout>
        ) : (
          <Callout tone='danger' title={t('resetPassword.invalidTitle')}>
            {t('resetPassword.invalidBody')}
          </Callout>
        )}
      </div>

      <div className='mt-6 flex flex-col gap-2'>
        <Link
          to='/login'
          className='inline-flex h-10 items-center justify-center rounded-xl bg-accent px-4 text-sm font-semibold text-white transition hover:bg-accent-hover dark:text-canvas'
        >
          {t('actions.backToSignIn')}
        </Link>
        <Link
          to='/forgot-password'
          className='inline-flex h-10 items-center justify-center rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-text transition hover:bg-surface-sunken'
        >
          {t('forgotPassword.link')}
        </Link>
      </div>
    </div>
  )
}
