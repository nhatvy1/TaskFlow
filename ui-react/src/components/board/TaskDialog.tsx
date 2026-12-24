import { useState, type FormEvent } from 'react'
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
  const [title, setTitle] = useState(initialTitle)
  const [description, setDescription] = useState(initialDescription ?? '')
  const [localError, setLocalError] = useState<string | null>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextTitle = title.trim()

    if (!nextTitle) {
      setLocalError('A card needs a title.')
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
      eyebrow={mode === 'create' ? 'New card' : 'Edit card'}
      title={mode === 'create' ? 'Add a card' : 'Update this card'}
      footer={
        <>
          <Button variant='secondary' onClick={onClose}>
            Cancel
          </Button>
          <Button type='submit' form={FORM_ID} loading={pending}>
            {mode === 'create' ? 'Create card' : 'Save changes'}
          </Button>
        </>
      }
    >
      <form id={FORM_ID} onSubmit={handleSubmit} className='space-y-4'>
        <Input
          label='Title'
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={120}
          autoFocus
          placeholder='Write the card title'
        />

        <Textarea
          label='Description'
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={2000}
          rows={5}
          placeholder='Add more context (optional)'
        />

        {localError || error ? (
          <p className='rounded-lg border border-danger/30 bg-danger-soft px-3 py-2 text-sm text-danger'>
            {localError ?? error}
          </p>
        ) : null}
      </form>
    </Dialog>
  )
}
