import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { Input } from '@/components/ui/input'
import { PageLoader } from '@/components/ui/page-loader'
import { PasswordInput } from '@/components/ui/password-input'
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  USERNAME_MAX_LENGTH,
  validateFullName,
  validatePassword,
  validateUsername,
} from '@/features/auth/validation'
import { getErrorMessage, isConflictError } from '@/lib/errors'
import { DEFAULT_AUTHENTICATED_PATH, getSafeNextPath } from '@/lib/navigation'
import { useAuth } from '@/providers/AuthProvider'

interface FieldErrors {
  fullName?: string
  username?: string
  password?: string
  confirmPassword?: string
}

export function RegisterPage() {
  const { t } = useTranslation('auth')
  const { user, isReady, register } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const nextParam = searchParams.get('next')
  const destination = getSafeNextPath(nextParam, DEFAULT_AUTHENTICATED_PATH)

  const [fullName, setFullName] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  if (!isReady) {
    return <PageLoader label={t('session.checking')} />
  }

  if (user) {
    return <Navigate to={destination} replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmedFullName = fullName.trim()
    const trimmedUsername = username.trim()

    const errors: FieldErrors = {
      fullName: validateFullName(trimmedFullName) ?? undefined,
      username: validateUsername(trimmedUsername) ?? undefined,
      password: validatePassword(password) ?? undefined,
      confirmPassword:
        confirmPassword.length === 0
          ? t('validation.passwordConfirmRequired')
          : confirmPassword !== password
            ? t('validation.passwordsDoNotMatch')
            : undefined,
    }

    if (Object.values(errors).some(Boolean)) {
      setFieldErrors(errors)
      setFormError(null)
      return
    }

    setFieldErrors({})
    setFormError(null)
    setPending(true)

    try {
      await register({
        fullName: trimmedFullName,
        username: trimmedUsername,
        password,
      })
      navigate(destination, { replace: true })
    } catch (err) {
      setFormError(
        isConflictError(err)
          ? t('register.usernameTaken')
          : getErrorMessage(err, t('register.createFallback')),
      )
    } finally {
      setPending(false)
    }
  }

  const loginPath = nextParam
    ? `/login?next=${encodeURIComponent(destination)}`
    : '/login'

  return (
    <div>
      <h1 className='font-display text-[1.75rem] font-semibold leading-tight tracking-[-0.03em] text-text'>
        {t('register.title')}
      </h1>
      <p className='mt-2 text-sm leading-6 text-text-muted'>
        {t('register.subtitle')}
      </p>

      <form onSubmit={handleSubmit} className='mt-6 space-y-3.5' noValidate>
        <Input
          label={t('register.fullNameLabel')}
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          maxLength={80}
          autoComplete='name'
          placeholder={t('register.fullNamePlaceholder')}
          error={fieldErrors.fullName}
        />

        <Input
          label={t('register.usernameLabel')}
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          maxLength={USERNAME_MAX_LENGTH}
          autoComplete='username'
          placeholder='alice'
          hint={t('register.usernameHint')}
          error={fieldErrors.username}
        />

        <PasswordInput
          label={t('register.passwordLabel')}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          maxLength={PASSWORD_MAX_LENGTH}
          autoComplete='new-password'
          placeholder={t('register.passwordPlaceholder')}
          error={fieldErrors.password}
        />

        <ul className='grid gap-1 text-xs text-text-muted sm:grid-cols-2'>
          <li
            className={
              password.length >= PASSWORD_MIN_LENGTH
                ? 'text-success'
                : undefined
            }
          >
            {t('register.passwordMinHint', { min: PASSWORD_MIN_LENGTH })}
          </li>
          <li
            className={
              password.length > 0 && password.length <= PASSWORD_MAX_LENGTH
                ? 'text-success'
                : undefined
            }
          >
            {t('register.passwordMaxHint', { max: PASSWORD_MAX_LENGTH })}
          </li>
        </ul>

        <PasswordInput
          label={t('register.confirmPasswordLabel')}
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          maxLength={PASSWORD_MAX_LENGTH}
          autoComplete='new-password'
          placeholder={t('register.confirmPasswordPlaceholder')}
          error={fieldErrors.confirmPassword}
        />

        {formError ? <Callout tone='danger'>{formError}</Callout> : null}

        <Button type='submit' fullWidth loading={pending}>
          {t('register.submit')}
        </Button>
      </form>

      <p className='mt-5 text-center text-sm text-text-muted'>
        {t('register.hasAccount')}{' '}
        <Link
          to={loginPath}
          className='font-semibold text-accent underline-offset-2 hover:underline'
        >
          {t('actions.signIn')}
        </Link>
      </p>
    </div>
  )
}
