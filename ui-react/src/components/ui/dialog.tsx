import { Modal } from '@heroui/react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/cn'
import { useMediaQuery } from '@/hooks/useMediaQuery'
import { XIcon } from './icons'

export interface DialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  eyebrow?: string
  title: string
  children: ReactNode
  footer?: ReactNode
  placement?: 'center' | 'bottom'
  size?: 'md' | 'lg'
  className?: string
}

export function Dialog({
  open,
  onOpenChange,
  eyebrow,
  title,
  children,
  footer,
  placement = 'center',
  size = 'md',
  className,
}: DialogProps) {
  const { t } = useTranslation()
  const isMobile = useMediaQuery('(max-width: 639px)')
  const resolvedPlacement =
    placement === 'bottom' || isMobile ? 'bottom' : placement

  return (
    <Modal isOpen={open} onOpenChange={onOpenChange}>
      <Modal.Backdrop>
        <Modal.Container
          placement={resolvedPlacement}
          size={size}
          scroll='inside'
        >
          <Modal.Dialog
            className={cn(
              'rounded-[16px] border border-border bg-surface p-0 shadow-[0_24px_64px_-16px_rgba(0,0,0,0.22)]',
              size === 'lg'
                ? 'w-[min(512px,calc(100vw-2rem))]'
                : 'w-[min(480px,calc(100vw-2rem))]',
              className,
            )}
          >
            <Modal.Header className='flex items-start justify-between gap-4 px-5 pb-2 pt-5'>
              <div className='min-w-0'>
                {eyebrow ? (
                  <p className='text-xs font-medium text-text-muted'>
                    {eyebrow}
                  </p>
                ) : null}
                <Modal.Heading className='mt-0.5 font-display text-lg font-medium tracking-[-0.01em] text-text'>
                  {title}
                </Modal.Heading>
              </div>
              <Modal.CloseTrigger
                aria-label={t('a11y.closeDialog')}
                className='grid h-8 w-8 shrink-0 place-items-center rounded-lg text-text-muted transition hover:bg-surface-sunken hover:text-text'
              >
                <XIcon className='h-4 w-4' />
              </Modal.CloseTrigger>
            </Modal.Header>
            <Modal.Body className='px-5 py-4'>{children}</Modal.Body>
            {footer ? (
              <Modal.Footer className='flex justify-end gap-2 border-t border-border px-5 py-3.5'>
                {footer}
              </Modal.Footer>
            ) : null}
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  )
}
