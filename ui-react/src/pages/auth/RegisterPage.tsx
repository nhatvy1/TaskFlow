import { useState, type FormEvent } from 'react'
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
    return <PageLoader label='Checking your session' />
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
          ? 'Confirm your password.'
          : confirmPassword !== password
            ? 'Passwords do not match.'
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
          ? 'That username is already taken. Try another one.'
          : getErrorMessage(err, 'Could not create your account.'),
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
        Create your account
      </h1>
      <p className='mt-2 text-sm leading-6 text-text-muted'>
        Start organizing work with boards and realtime collaboration.
      </p>

      <form onSubmit={handleSubmit} className='mt-6 space-y-3.5' noValidate>
        <Input
          label='Full name'
          value={fullName}
          onChange={(event) => setFullName(event.target.value)}
          maxLength={80}
          autoComplete='name'
          placeholder='Alice Nguyen'
          error={fieldErrors.fullName}
        />

        <Input
          label='Username'
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          maxLength={USERNAME_MAX_LENGTH}
          autoComplete='username'
          placeholder='alice'
          hint='3–32 characters: letters, numbers, dots, underscores or hyphens.'
          error={fieldErrors.username}
        />

        <PasswordInput
          label='Password'
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          maxLength={PASSWORD_MAX_LENGTH}
          autoComplete='new-password'
          placeholder='At least 8 characters'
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
            ✓ At least {PASSWORD_MIN_LENGTH} characters
          </li>
          <li
            className={
              password.length > 0 && password.length <= PASSWORD_MAX_LENGTH
                ? 'text-success'
                : undefined
            }
          >
            ✓ Up to {PASSWORD_MAX_LENGTH} characters
          </li>
        </ul>

        <PasswordInput
          label='Confirm password'
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          maxLength={PASSWORD_MAX_LENGTH}
          autoComplete='new-password'
          placeholder='Repeat your password'
          error={fieldErrors.confirmPassword}
        />

        {formError ? <Callout tone='danger'>{formError}</Callout> : null}

        <Button type='submit' fullWidth loading={pending}>
          Create account
        </Button>
      </form>

      <p className='mt-5 text-center text-sm text-text-muted'>
        Already have an account?{' '}
        <Link
          to={loginPath}
          className='font-semibold text-accent underline-offset-2 hover:underline'
        >
          Sign in
        </Link>
      </p>
    </div>
  )
}
