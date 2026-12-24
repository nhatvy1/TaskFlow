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
        'rounded-2xl border border-dashed border-border bg-surface/60 px-6 py-12 text-center',
        className,
      )}
    >
      {icon ? (
        <div className='mx-auto grid h-11 w-11 place-items-center rounded-xl bg-accent-soft text-lg font-bold text-accent'>
          {icon}
        </div>
      ) : null}
      <h2 className='mt-4 text-base font-semibold text-text'>{title}</h2>
      <p className='mx-auto mt-1 max-w-md text-sm leading-6 text-text-muted'>
        {description}
      </p>
      {action ? <div className='mt-4 flex justify-center'>{action}</div> : null}
    </div>
  )
}
