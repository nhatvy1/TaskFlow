import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from './button'
import { Dialog } from './dialog'
import { Input } from './input'

const FORM_ID = 'prompt-dialog-form'

export function PromptDialog({
  open,
  onOpenChange,
  title,
  label,
  initialValue = '',
  pending = false,
  onSubmit,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  label: string
  initialValue?: string
  pending?: boolean
  onSubmit: (value: string) => void
}) {
  const { t } = useTranslation()
  const [value, setValue] = useState(initialValue)
  const [wasOpen, setWasOpen] = useState(open)

  if (open !== wasOpen) {
    setWasOpen(open)

    if (open) {
      setValue(initialValue)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const next = value.trim()

    if (next) {
      onSubmit(next)
    }
  }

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
          <Button type='submit' form={FORM_ID} loading={pending}>
            {t('actions.save')}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit}>
        <Input
          label={label}
          value={value}
          onChange={(event) => setValue(event.target.value)}
          autoFocus
        />
      </form>
    </Dialog>
  )
}
