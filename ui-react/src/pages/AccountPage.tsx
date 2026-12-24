import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { useTheme } from '@/hooks/useTheme'
import type { Theme } from '@/lib/theme'
import { useAuth } from '@/providers/AuthProvider'

const themeOptions: Array<{
  value: Theme
  label: string
  description: string
  icon: string
}> = [
  {
    value: 'light',
    label: 'Light',
    description: 'Bright surface with dark text.',
    icon: '☀',
  },
  {
    value: 'dark',
    label: 'Dark',
    description: 'Low-light surface with light text.',
    icon: '☾',
  },
]

export function AccountPage() {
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
      <p className='text-[10px] font-bold uppercase tracking-[0.16em] text-text-muted'>
        Settings
      </p>
      <h1 className='mt-1 text-2xl font-semibold tracking-tight text-text'>
        Account
      </h1>
      <p className='mt-1 text-sm leading-6 text-text-muted'>
        Manage your sign-in identity, appearance and session.
      </p>

      <section className='mt-6 rounded-2xl border border-border bg-surface p-5 sm:p-6'>
        <h2 className='text-base font-semibold text-text'>Account details</h2>
        <p className='mt-1 text-sm text-text-muted'>
          Your account uses a username to sign in. Email addresses are not
          stored by the current backend.
        </p>

        <dl className='mt-4 grid gap-4 text-sm sm:grid-cols-2'>
          <div>
            <dt className='text-[10px] font-bold uppercase tracking-[0.14em] text-text-muted'>
              Username
            </dt>
            <dd className='mt-1 font-medium text-text'>@{user.username}</dd>
          </div>
          <div>
            <dt className='text-[10px] font-bold uppercase tracking-[0.14em] text-text-muted'>
              Full name
            </dt>
            <dd className='mt-1 font-medium text-text'>{user.fullName}</dd>
          </div>
        </dl>

        <div className='mt-5 border-t border-border pt-4'>
          <h3 className='text-sm font-semibold text-text'>Security</h3>
          <Callout tone='info' className='mt-2'>
            Password changes and account deletion are not supported by the
            current backend, so those controls are hidden. The demo account
            cannot change its password, email or delete itself.
          </Callout>
        </div>

        <div className='mt-5 flex flex-wrap gap-2'>
          <Button variant='secondary' onClick={handleSignOut}>
            Sign out
          </Button>
        </div>
      </section>

      <section className='mt-5 rounded-2xl border border-border bg-surface p-5 sm:p-6'>
        <h2 className='text-base font-semibold text-text'>Appearance</h2>
        <p className='mt-1 text-sm text-text-muted'>
          Choose how Pipeline looks on this device.
        </p>

        <div
          role='group'
          aria-label='Theme'
          className='mt-4 grid gap-3 sm:grid-cols-2'
        >
          {themeOptions.map((option) => {
            const selected = theme === option.value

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
                  className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg text-base ${
                    selected
                      ? 'bg-surface text-accent'
                      : 'bg-surface-sunken text-text-muted'
                  }`}
                >
                  {option.icon}
                </span>
                <span className='min-w-0'>
                  <span className='flex items-center gap-2 text-sm font-semibold text-text'>
                    {option.label}
                    {selected ? (
                      <span className='text-[10px] font-bold uppercase tracking-wider text-accent'>
                        Active
                      </span>
                    ) : null}
                  </span>
                  <span className='mt-0.5 block text-xs leading-5 text-text-muted'>
                    {option.description}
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
