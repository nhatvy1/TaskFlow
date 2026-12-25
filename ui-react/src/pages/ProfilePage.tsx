import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Avatar } from '@/components/ui/avatar'
import { Callout } from '@/components/ui/callout'
import { useAuth } from '@/providers/AuthProvider'

export function ProfilePage() {
  const { t, i18n } = useTranslation('settings')
  const { user } = useAuth()

  if (!user) {
    return null
  }

  const joined = new Intl.DateTimeFormat(i18n.language, {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(user.createdAt))

  return (
    <div className='mx-auto w-full max-w-3xl px-4 py-8 sm:px-6'>
      <p className='text-sm font-semibold text-text-muted'>
        {t('nav.settings')}
      </p>
      <h1 className='mt-1.5 text-[28px] font-medium leading-8 tracking-[-0.025em] text-text'>
        {t('nav.profile')}
      </h1>
      <p className='mt-1 text-sm leading-6 text-text-muted'>
        {t('profilePage.description')}
      </p>

      <section className='mt-6 rounded-[16px] border border-border bg-surface p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-6'>
        <div className='flex flex-col gap-4 sm:flex-row sm:items-center'>
          <Avatar name={user.fullName} size='xl' />
          <div className='min-w-0'>
            <h2 className='truncate text-lg font-semibold text-text'>
              {user.fullName}
            </h2>
            <p className='text-sm text-text-muted'>@{user.username}</p>
            <p className='mt-1 text-xs text-text-muted'>
              {t('profilePage.joined', { date: joined })}
            </p>
          </div>
        </div>

        <dl className='mt-6 grid gap-4 border-t border-border pt-5 text-sm sm:grid-cols-2'>
          <div>
            <dt className='text-sm font-semibold text-text-muted'>
              {t('profilePage.displayName')}
            </dt>
            <dd className='mt-1 font-medium text-text'>{user.fullName}</dd>
          </div>
          <div>
            <dt className='text-sm font-semibold text-text-muted'>
              {t('profilePage.username')}
            </dt>
            <dd className='mt-1 font-medium text-text'>@{user.username}</dd>
          </div>
        </dl>

        <Callout
          tone='info'
          className='mt-5'
          title={t('profilePage.editingUnavailableTitle')}
        >
          {t('profilePage.editingUnavailableDescription')}
        </Callout>

        <div className='mt-5 flex flex-wrap gap-2'>
          <Link
            to='/settings/account'
            className='inline-flex h-10 items-center justify-center rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-text transition hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30'
          >
            {t('profilePage.accountSettings')}
          </Link>
          <Link
            to='/workspaces'
            className='inline-flex h-10 items-center justify-center rounded-xl bg-accent px-4 text-sm font-semibold text-white transition hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 dark:text-canvas'
          >
            {t('actions.backToWorkspaces')}
          </Link>
        </div>
      </section>
    </div>
  )
}
