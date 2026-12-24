import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export type CalloutTone = 'info' | 'success' | 'warning' | 'danger'

const tones: Record<CalloutTone, string> = {
  info: 'border-accent/25 bg-accent-soft text-text',
  success: 'border-success/30 bg-success/10 text-text',
  warning: 'border-warning/30 bg-warning/10 text-text',
  danger: 'border-danger/30 bg-danger-soft text-danger',
}

export function Callout({
  tone = 'info',
  title,
  children,
  className,
  action,
}: {
  tone?: CalloutTone
  title?: string
  children?: ReactNode
  className?: string
  action?: ReactNode
}) {
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn(
        'rounded-lg border px-3 py-2 text-sm leading-6',
        tones[tone],
        className,
      )}
    >
      {title ? <p className='font-semibold'>{title}</p> : null}
      {children ? (
        <div className={title ? 'mt-0.5 text-text-muted' : undefined}>
          {children}
        </div>
      ) : null}
      {action ? <div className='mt-2'>{action}</div> : null}
    </div>
  )
}
