import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { getErrorMessage } from '@/lib/errors'
import { useAuth } from '@/providers/AuthProvider'

type Mode = 'login' | 'register'

export function HomePage() {
  const navigate = useNavigate()
  const { user, isReady, login, register } = useAuth()
  const [mode, setMode] = useState<Mode>('login')
  const [username, setUsername] = useState('')
  const [fullName, setFullName] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  useEffect(() => {
    if (isReady && user) {
      navigate('/boards', { replace: true })
    }
  }, [isReady, navigate, user])

  function switchMode(nextMode: Mode) {
    setMode(nextMode)
    setError(null)
    setPassword('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setPending(true)

    try {
      if (mode === 'login') {
        await login(username.trim(), password)
      } else {
        await register({
          username: username.trim(),
          password,
          fullName: fullName.trim(),
        })
      }

      navigate('/boards', { replace: true })
    } catch (err) {
      setError(
        getErrorMessage(
          err,
          mode === 'login'
            ? 'Could not sign in. Check your details and try again.'
            : 'Could not create your account.',
        ),
      )
    } finally {
      setPending(false)
    }
  }

  async function handleDemoLogin() {
    setError(null)
    setPending(true)

    try {
      await login('alice', 'password123')
      navigate('/boards', { replace: true })
    } catch (err) {
      setError(getErrorMessage(err, 'Could not sign in to the demo account.'))
    } finally {
      setPending(false)
    }
  }

  if (!isReady || user) {
    return (
      <main className='flex min-h-screen items-center justify-center bg-canvas'>
        <div className='flex items-center gap-3 text-sm text-text-muted'>
          <span className='h-5 w-5 animate-spin rounded-full border-2 border-border border-t-accent' />
          Loading your workspace
        </div>
      </main>
    )
  }

  return (
    <main className='flex min-h-screen items-center justify-center bg-canvas px-4 py-12'>
      <div className='w-full max-w-[360px] rounded-2xl border border-border bg-surface p-7 shadow-[0_20px_50px_rgba(20,20,18,0.08)]'>
        <div className='flex items-center gap-2.5'>
          <span className='grid h-8 w-8 place-items-center rounded-lg bg-accent text-xs font-black text-white dark:text-canvas'>
            P
          </span>
          <span className='text-[15px] font-semibold tracking-tight'>
            Pipeline
          </span>
        </div>

        <h1 className='mt-5 text-lg font-semibold tracking-tight text-text'>
          Move work forward, together.
        </h1>
        <p className='mt-1 text-sm leading-6 text-text-muted'>
          Sign in to open your team&apos;s boards.
        </p>

        <div className='mt-6 flex rounded-lg bg-surface-sunken p-1'>
          {(['login', 'register'] as const).map((item) => (
            <button
              key={item}
              type='button'
              onClick={() => switchMode(item)}
              className={`flex-1 rounded-md px-3 py-1.5 text-xs font-semibold capitalize transition ${
                mode === item
                  ? 'bg-surface text-text shadow-sm'
                  : 'text-text-muted hover:text-text'
              }`}
            >
              {item}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className='mt-5 space-y-3.5'>
          <Input
            label='Username'
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            required
            minLength={3}
            maxLength={32}
            autoComplete='username'
            placeholder='alice'
          />

          {mode === 'register' ? (
            <Input
              label='Full name'
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              required
              maxLength={80}
              autoComplete='name'
              placeholder='Alice Nguyen'
            />
          ) : null}

          <Input
            label='Password'
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
            minLength={8}
            maxLength={72}
            type='password'
            autoComplete={
              mode === 'login' ? 'current-password' : 'new-password'
            }
            placeholder='At least 8 characters'
          />

          {error ? (
            <p className='rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger'>
              {error}
            </p>
          ) : null}

          <Button type='submit' loading={pending} fullWidth>
            {mode === 'login' ? 'Sign in' : 'Create account'}
          </Button>
        </form>

        <div className='mt-5 border-t border-border pt-4'>
          <button
            type='button'
            onClick={handleDemoLogin}
            disabled={pending}
            className='w-full rounded-lg border border-border bg-surface px-3 py-2 text-xs font-semibold text-text-muted transition hover:border-border-strong hover:text-text disabled:cursor-not-allowed disabled:opacity-50'
          >
            Try the demo account
          </button>
          <p className='mt-2 text-center text-[11px] text-text-muted'>
            alice / password123
          </p>
        </div>
      </div>
    </main>
  )
}
