import { Link } from 'react-router-dom'
import { Callout } from '@/components/ui/callout'
import { EmptyState } from '@/components/ui/empty-state'
import { BellIcon } from '@/components/ui/icons'

export function NotificationsPage() {
  return (
    <div className='mx-auto w-full max-w-3xl px-4 py-8 sm:px-6'>
      <p className='text-sm font-semibold text-text-muted'>Inbox</p>
      <h1 className='mt-1.5 text-[28px] font-medium leading-8 tracking-[-0.025em] text-text'>
        Notifications
      </h1>
      <p className='mt-1 text-sm leading-6 text-text-muted'>
        Board invitations, card assignments, mentions and due-date reminders
        appear here.
      </p>

      <div className='mt-6'>
        <EmptyState
          icon={<BellIcon className='h-5 w-5' />}
          title='No notifications yet'
          description='The current backend does not store notifications, so filters, read controls and the header badge are hidden. Live updates still arrive on open boards.'
          action={
            <Link
              to='/workspace/personal'
              className='inline-flex h-10 items-center justify-center rounded-xl bg-accent px-4 text-sm font-semibold text-white transition hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 dark:text-canvas'
            >
              Open your boards
            </Link>
          }
        />
      </div>

      <Callout tone='info' className='mt-4'>
        When notifications are supported by the backend, this page will list
        unread items, let you mark them as read and link each one back to the
        right board or card.
      </Callout>
    </div>
  )
}
