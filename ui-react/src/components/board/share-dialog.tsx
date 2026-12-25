import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import type { BoardMember } from '@/lib/types'
import { Avatar } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

export function ShareDialog({
  open,
  onOpenChange,
  members,
  canManage,
  pending,
  onInvite,
  onRemove,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  members: BoardMember[]
  canManage: boolean
  pending: boolean
  onInvite: (username: string) => void
  onRemove: (member: BoardMember) => void
}) {
  const { t } = useTranslation('board')
  const [username, setUsername] = useState('')

  function handleInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = username.trim()

    if (!value) {
      return
    }

    onInvite(value)
    setUsername('')
  }

  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      eyebrow={t('labels.members')}
      title={t('share.title')}
    >
      <div className='space-y-4'>
        <ul className='space-y-2'>
          {members.map((member) => (
            <li
              key={member.id}
              className='flex items-center gap-3 rounded-xl border border-border bg-surface p-3'
            >
              <Avatar name={member.fullName} size='lg' />
              <div className='min-w-0 flex-1'>
                <p className='truncate text-sm font-medium text-text'>
                  {member.fullName}
                </p>
                <p className='text-xs text-text-muted'>
                  @{member.username} · {t(`roles.${member.role}`)}
                </p>
              </div>
              {canManage && member.role !== 'owner' ? (
                <Button
                  size='sm'
                  variant='ghost'
                  onClick={() => onRemove(member)}
                >
                  {t('actions.remove')}
                </Button>
              ) : null}
            </li>
          ))}
        </ul>

        {canManage ? (
          <form onSubmit={handleInvite} className='flex items-end gap-2'>
            <div className='flex-1'>
              <Input
                label={t('share.inviteLabel')}
                value={username}
                onChange={(event) => setUsername(event.target.value)}
                placeholder={t('share.invitePlaceholder')}
                maxLength={32}
              />
            </div>
            <Button
              type='submit'
              loading={pending}
              disabled={!username.trim()}
              className='shrink-0'
            >
              {t('actions.invite')}
            </Button>
          </form>
        ) : null}
      </div>
    </Dialog>
  )
}
