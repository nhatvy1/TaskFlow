import type { BoardMember } from '@/lib/types'
import { cn } from '@/lib/cn'

const sizes = {
  sm: 'h-6 w-6 text-[9px]',
  md: 'h-7 w-7 text-[10px]',
  lg: 'h-9 w-9 text-xs',
  xl: 'h-16 w-16 text-lg',
}

export function initials(name: string) {
  return name
    .split(/\s+/)
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

export function Avatar({
  name,
  size = 'md',
  className,
}: {
  name: string
  size?: keyof typeof sizes
  className?: string
}) {
  return (
    <span
      title={name}
      className={cn(
        'grid place-items-center rounded-full border-2 border-surface bg-accent-soft font-semibold text-accent',
        sizes[size],
        className,
      )}
    >
      {initials(name)}
    </span>
  )
}

export function AvatarGroup({
  members,
  max = 3,
}: {
  members: BoardMember[]
  max?: number
}) {
  const visible = members.slice(0, max)
  const extra = members.length - visible.length

  return (
    <div className='flex items-center'>
      {visible.map((member) => (
        <Avatar
          key={member.id}
          name={member.fullName}
          className='-ml-1.5 first:ml-0'
        />
      ))}
      {extra > 0 ? (
        <span className='-ml-1.5 grid h-7 w-7 place-items-center rounded-full border-2 border-surface bg-surface-sunken text-[10px] font-medium text-text-muted'>
          +{extra}
        </span>
      ) : null}
    </div>
  )
}
