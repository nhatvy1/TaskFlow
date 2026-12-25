import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

const FORM_ID = 'card-dialog-form'

export function TaskDialog({
  mode,
  initialTitle = '',
  initialDescription = '',
  pending = false,
  error,
  onClose,
  onSubmit,
}: {
  mode: 'create' | 'edit'
  initialTitle?: string
  initialDescription?: string | null
  pending?: boolean
  error?: string | null
  onClose: () => void
  onSubmit: (input: { title: string; description: string }) => void
}) {
  const { t } = useTranslation('board')
  const [title, setTitle] = useState(initialTitle)
  const [description, setDescription] = useState(initialDescription ?? '')
  const [localError, setLocalError] = useState<string | null>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextTitle = title.trim()

    if (!nextTitle) {
      setLocalError(t('validation.taskTitleRequired'))
      return
    }

    setLocalError(null)
    onSubmit({
      title: nextTitle,
      description: description.trim(),
    })
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
      eyebrow={
        mode === 'create' ? t('card.eyebrowCreate') : t('card.eyebrowEdit')
      }
      title={mode === 'create' ? t('card.titleCreate') : t('card.titleEdit')}
      footer={
        <>
          <Button variant='secondary' onClick={onClose}>
            {t('actions.cancel')}
          </Button>
          <Button type='submit' form={FORM_ID} loading={pending}>
            {mode === 'create' ? t('card.createSubmit') : t('card.saveSubmit')}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} className='space-y-4'>
        <Input
          label={t('card.titleLabel')}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={120}
          autoFocus
          placeholder={t('card.titlePlaceholder')}
        />

        <Textarea
          label={t('card.descriptionLabel')}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={2000}
          rows={5}
          placeholder={t('card.descriptionPlaceholder')}
        />

        {localError || error ? (
          <p className='rounded-xl border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger'>
            {localError ?? error}
          </p>
        ) : null}
      </form>
    </Dialog>
  )
}
