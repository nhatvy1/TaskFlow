import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { MoonIcon, SunIcon } from '@/components/ui/icons'
import type { ComponentType, SVGProps } from 'react'
import { useTheme } from '@/hooks/useTheme'
import type { Theme } from '@/lib/theme'
import { useAuth } from '@/providers/AuthProvider'

const themeOptions: Array<{
  value: Theme
  icon: ComponentType<SVGProps<SVGSVGElement>>
}> = [
  {
    value: 'light',
    icon: SunIcon,
  },
  {
    value: 'dark',
    icon: MoonIcon,
  },
]

export function AccountPage() {
  const { t } = useTranslation('settings')
  const { user, logout } = useAuth()
  const { theme, setTheme } = useTheme()
  const navigate = useNavigate()

  if (!user) {
    return null
  }

  function handleSignOut() {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className='mx-auto w-full max-w-3xl px-4 py-8 sm:px-6'>
      <p className='text-sm font-semibold text-text-muted'>
        {t('nav.settings')}
      </p>
      <h1 className='mt-1.5 text-[28px] font-medium leading-8 tracking-[-0.025em] text-text'>
        {t('nav.account')}
      </h1>
      <p className='mt-1 text-sm leading-6 text-text-muted'>
        {t('accountPage.description')}
      </p>

      <section className='mt-6 rounded-[16px] border border-border bg-surface p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-6'>
        <h2 className='text-base font-semibold text-text'>
          {t('accountPage.detailsTitle')}
        </h2>
        <p className='mt-1 text-sm text-text-muted'>
          {t('accountPage.detailsDescription')}
        </p>

        <dl className='mt-4 grid gap-4 text-sm sm:grid-cols-2'>
          <div>
            <dt className='text-sm font-semibold text-text-muted'>
              {t('accountPage.username')}
            </dt>
            <dd className='mt-1 font-medium text-text'>@{user.username}</dd>
          </div>
          <div>
            <dt className='text-sm font-semibold text-text-muted'>
              {t('accountPage.fullName')}
            </dt>
            <dd className='mt-1 font-medium text-text'>{user.fullName}</dd>
          </div>
        </dl>

        <div className='mt-5 border-t border-border pt-4'>
          <h3 className='text-sm font-semibold text-text'>
            {t('accountPage.security')}
          </h3>
          <Callout tone='info' className='mt-2'>
            {t('accountPage.securityDescription')}
          </Callout>
        </div>

        <div className='mt-5 flex flex-wrap gap-2'>
          <Button variant='secondary' onClick={handleSignOut}>
            {t('actions.signOut')}
          </Button>
        </div>
      </section>

      <section className='mt-5 rounded-[16px] border border-border bg-surface p-5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-6'>
        <h2 className='text-base font-semibold text-text'>
          {t('accountPage.appearance')}
        </h2>
        <p className='mt-1 text-sm text-text-muted'>
          {t('accountPage.appearanceDescription')}
        </p>

        <div
          role='group'
          aria-label={t('labels.theme')}
          className='mt-4 grid gap-3 sm:grid-cols-2'
        >
          {themeOptions.map((option) => {
            const selected = theme === option.value
            const OptionIcon = option.icon

            return (
              <button
                key={option.value}
                type='button'
                aria-pressed={selected}
                onClick={() => setTheme(option.value)}
                className={`flex items-start gap-3 rounded-xl border p-4 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 ${
                  selected
                    ? 'border-accent bg-accent-soft'
                    : 'border-border bg-surface hover:border-border-strong hover:bg-surface-sunken'
                }`}
              >
                <span
                  aria-hidden='true'
                  className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${
                    selected
                      ? 'bg-surface text-accent'
                      : 'bg-surface-sunken text-text-muted'
                  }`}
                >
                  <OptionIcon className='h-4 w-4' />
                </span>
                <span className='min-w-0'>
                  <span className='flex items-center gap-2 text-sm font-semibold text-text'>
                    {t(`accountPage.theme.${option.value}.label`)}
                    {selected ? (
                      <span className='text-xs font-medium text-accent'>
                        {t('accountPage.active')}
                      </span>
                    ) : null}
                  </span>
                  <span className='mt-0.5 block text-xs leading-5 text-text-muted'>
                    {t(`accountPage.theme.${option.value}.description`)}
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      </section>
    </div>
  )
}
