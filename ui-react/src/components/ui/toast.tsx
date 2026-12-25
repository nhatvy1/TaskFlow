import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { IconButton } from './icon-button'
import { XIcon } from './icons'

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
  const { t } = useTranslation()

  return (
    <div
      role='status'
      aria-live='polite'
      data-testid={testId}
      className='fixed bottom-5 right-5 z-[60] w-full max-w-sm rounded-[12px] border border-border border-l-4 border-l-accent bg-surface p-4 text-text shadow-[0_20px_48px_-16px_rgba(0,0,0,0.25)]'
    >
      <div className='flex items-start gap-3'>
        <div className='min-w-0 flex-1'>
          <p className='text-[13px] font-medium text-accent'>{title}</p>
          <div className='mt-1 text-sm leading-5 text-text-muted'>
            {children}
          </div>
        </div>
        <IconButton
          label={t('a11y.dismissNotification')}
          onClick={onDismiss}
          className='h-6 w-6'
        >
          <XIcon className='h-3.5 w-3.5' />
        </IconButton>
      </div>
    </div>
  )
}
