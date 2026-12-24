import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon?: ReactNode
  title: string
  description: string
  action?: ReactNode
  className?: string
}) {
  return (
    <div
      className={cn(
        'rounded-[16px] border border-dashed border-border-strong bg-surface-sunken px-6 py-12 text-center',
        className,
      )}
    >
      {icon ? (
        <div className='mx-auto grid h-11 w-11 place-items-center rounded-[10px] bg-accent-soft text-accent'>
          {icon}
        </div>
      ) : null}
      <h2 className='mt-4 text-base font-medium text-text'>{title}</h2>
      <p className='mx-auto mt-1 max-w-md text-sm leading-6 text-text-muted'>
        {description}
      </p>
      {action ? <div className='mt-4 flex justify-center'>{action}</div> : null}
    </div>
  )
}
