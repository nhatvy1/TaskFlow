import { Modal } from '@heroui/react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { useMediaQuery } from '@/hooks/useMediaQuery'

export interface DialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  eyebrow?: string
  title: string
  children: ReactNode
  footer?: ReactNode
  placement?: 'center' | 'bottom'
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
  className,
}: DialogProps) {
  const isMobile = useMediaQuery('(max-width: 639px)')
  const resolvedPlacement =
    placement === 'bottom' || isMobile ? 'bottom' : placement

  return (
    <Modal isOpen={open} onOpenChange={onOpenChange}>
      <Modal.Backdrop>
        <Modal.Container
          placement={resolvedPlacement}
          size='md'
          scroll='inside'
        >
          <Modal.Dialog
            className={cn(
              'w-[min(480px,calc(100vw-2rem))] rounded-2xl border border-border bg-surface p-0 shadow-2xl',
              className,
            )}
          >
            <Modal.Header className='flex items-start justify-between gap-4 px-6 pb-2 pt-5'>
              <div>
                {eyebrow ? (
                  <p className='text-[11px] font-semibold uppercase tracking-[0.18em] text-text-muted'>
                    {eyebrow}
                  </p>
                ) : null}
                <Modal.Heading className='mt-1 text-xl font-semibold tracking-tight text-text'>
                  {title}
                </Modal.Heading>
              </div>
              <Modal.CloseTrigger
                aria-label='Close dialog'
                className='grid h-8 w-8 place-items-center rounded-lg border border-border bg-surface text-text-muted transition hover:bg-surface-sunken'
              >
                ×
              </Modal.CloseTrigger>
            </Modal.Header>
            <Modal.Body className='px-6 py-4'>{children}</Modal.Body>
            {footer ? (
              <Modal.Footer className='flex justify-end gap-2 border-t border-border px-6 py-4'>
                {footer}
              </Modal.Footer>
            ) : null}
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  )
}
