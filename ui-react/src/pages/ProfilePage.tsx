import { Link } from 'react-router-dom'
import { Avatar } from '@/components/ui/avatar'
import { Callout } from '@/components/ui/callout'
import { useAuth } from '@/providers/AuthProvider'

export function ProfilePage() {
  const { user } = useAuth()

  if (!user) {
    return null
  }

  const joined = new Intl.DateTimeFormat('en', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(user.createdAt))

  return (
    <div className='mx-auto w-full max-w-3xl px-4 py-8 sm:px-6'>
      <p className='text-[10px] font-bold uppercase tracking-[0.16em] text-text-muted'>
        Settings
      </p>
      <h1 className='mt-1 text-2xl font-semibold tracking-tight text-text'>
        Profile
      </h1>
      <p className='mt-1 text-sm leading-6 text-text-muted'>
        How you appear to teammates on boards you share.
      </p>

      <section className='mt-6 rounded-2xl border border-border bg-surface p-5 sm:p-6'>
        <div className='flex flex-col gap-4 sm:flex-row sm:items-center'>
          <Avatar name={user.fullName} size='xl' />
          <div className='min-w-0'>
            <h2 className='truncate text-lg font-semibold text-text'>
              {user.fullName}
            </h2>
            <p className='text-sm text-text-muted'>@{user.username}</p>
            <p className='mt-1 text-xs text-text-muted'>Joined {joined}</p>
          </div>
        </div>

        <dl className='mt-6 grid gap-4 border-t border-border pt-5 text-sm sm:grid-cols-2'>
          <div>
            <dt className='text-[10px] font-bold uppercase tracking-[0.14em] text-text-muted'>
              Display name
            </dt>
            <dd className='mt-1 font-medium text-text'>{user.fullName}</dd>
          </div>
          <div>
            <dt className='text-[10px] font-bold uppercase tracking-[0.14em] text-text-muted'>
              Username
            </dt>
            <dd className='mt-1 font-medium text-text'>@{user.username}</dd>
          </div>
        </dl>

        <Callout
          tone='info'
          className='mt-5'
          title='Profile editing is not available'
        >
          The current backend does not support editing your display name,
          biography or uploading an avatar image. Those controls are hidden
          until the API supports them.
        </Callout>

        <div className='mt-5 flex flex-wrap gap-2'>
          <Link
            to='/settings/account'
            className='inline-flex h-10 items-center justify-center rounded-lg border border-border bg-surface px-4 text-sm font-semibold text-text transition hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30'
          >
            Account settings
          </Link>
          <Link
            to='/workspaces'
            className='inline-flex h-10 items-center justify-center rounded-lg bg-accent px-4 text-sm font-semibold text-white transition hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 dark:text-canvas'
          >
            Back to workspaces
          </Link>
        </div>
      </section>
    </div>
  )
}
