import { useTranslation } from 'react-i18next'
import { Button } from './button'
import { Dialog } from './dialog'

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  pending = false,
  onConfirm,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description: string
  confirmLabel?: string
  pending?: boolean
  onConfirm: () => void
}) {
  const { t } = useTranslation()

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      footer={
        <>
          <Button variant='secondary' onClick={() => onOpenChange(false)}>
            {t('actions.cancel')}
          </Button>
          <Button variant='danger' loading={pending} onClick={onConfirm}>
            {confirmLabel ?? t('actions.delete')}
          </Button>
        </>
      }
    >
      <p className='text-sm leading-6 text-text-muted'>{description}</p>
    </Dialog>
  )
}
