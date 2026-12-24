import type { ReactNode } from 'react'
import { IconButton } from './icon-button'

export function Toast({
  title,
  children,
  onDismiss,
  testId,
}: {
  title: string
  children: ReactNode
  onDismiss: () => void
  testId?: string
}) {
  return (
    <div
      role='status'
      aria-live='polite'
      data-testid={testId}
      className='fixed bottom-5 right-5 z-[60] w-full max-w-sm rounded-xl border border-border border-l-4 border-l-warning bg-surface p-4 text-text shadow-xl'
    >
      <div className='flex items-start gap-3'>
        <div className='min-w-0 flex-1'>
          <p className='text-[11px] font-bold uppercase tracking-[0.16em] text-warning'>
            {title}
          </p>
          <div className='mt-1 text-sm leading-5 text-text-muted'>
            {children}
          </div>
        </div>
        <IconButton
          label='Dismiss notification'
          onClick={onDismiss}
          className='h-6 w-6 border-warning/40 text-warning'
        >
          ×
        </IconButton>
      </div>
    </div>
  )
}
