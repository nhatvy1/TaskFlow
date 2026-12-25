import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { Input } from '@/components/ui/input'
import { PageLoader } from '@/components/ui/page-loader'
import { PasswordInput } from '@/components/ui/password-input'
import { getErrorMessage } from '@/lib/errors'
import { DEFAULT_AUTHENTICATED_PATH, getSafeNextPath } from '@/lib/navigation'
import { useAuth } from '@/providers/AuthProvider'

type PendingAction = 'form' | 'demo' | null

export function LoginPage() {
  const { t } = useTranslation('auth')
  const { user, isReady, login } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const nextParam = searchParams.get('next')
  const destination = getSafeNextPath(nextParam, DEFAULT_AUTHENTICATED_PATH)

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState<PendingAction>(null)

  if (!isReady) {
    return <PageLoader label={t('session.checking')} />
  }

  if (user) {
    return <Navigate to={destination} replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedUsername = username.trim()

    if (!trimmedUsername || !password) {
      setError(t('login.usernamePasswordRequired'))
      return
    }

    setError(null)
    setPending('form')

    try {
      await login(trimmedUsername, password)
      navigate(destination, { replace: true })
    } catch (err) {
      setError(getErrorMessage(err, t('login.signInFallback')))
    } finally {
      setPending(null)
    }
  }

  async function handleDemoLogin() {
    setError(null)
    setPending('demo')

    try {
      await login('alice', 'password123')
      navigate(destination, { replace: true })
    } catch (err) {
      setError(getErrorMessage(err, t('login.demoFallback')))
    } finally {
      setPending(null)
    }
  }

  const registerPath = nextParam
    ? `/register?next=${encodeURIComponent(destination)}`
    : '/register'

  return (
    <div>
      <h1 className='font-display text-[1.75rem] font-semibold leading-tight tracking-[-0.03em] text-text'>
        {t('login.title')}
      </h1>
      <p className='mt-2 text-sm leading-6 text-text-muted'>
        {t('login.subtitle')}
      </p>

      <form onSubmit={handleSubmit} className='mt-6 space-y-3.5' noValidate>
        <Input
          label={t('login.usernameLabel')}
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          required
          maxLength={32}
          autoComplete='username'
          placeholder='alice'
        />

        <PasswordInput
          label={t('login.passwordLabel')}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          maxLength={72}
          autoComplete='current-password'
          placeholder={t('login.passwordPlaceholder')}
        />

        {error ? <Callout tone='danger'>{error}</Callout> : null}

        <Button
          type='submit'
          fullWidth
          loading={pending === 'form'}
          disabled={pending !== null}
        >
          {t('actions.signIn')}
        </Button>
      </form>

      <div className='mt-5 border-t border-border pt-4'>
        <Button
          variant='secondary'
          fullWidth
          loading={pending === 'demo'}
          disabled={pending !== null}
          onClick={handleDemoLogin}
        >
          {t('login.demoButton')}
        </Button>
        <p className='mt-2 text-center text-xs text-text-muted'>
          {t('login.demoCredentials')}
        </p>
      </div>

      <p className='mt-5 text-center text-sm text-text-muted'>
        {t('login.newToTaskflow')}{' '}
        <Link
          to={registerPath}
          className='font-semibold text-accent underline-offset-2 hover:underline'
        >
          {t('actions.createAccount')}
        </Link>
      </p>
    </div>
  )
}
