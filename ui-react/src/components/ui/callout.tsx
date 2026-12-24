import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export type CalloutTone = 'info' | 'success' | 'warning' | 'danger'

const tones: Record<CalloutTone, string> = {
  info: 'border-accent/20 bg-accent-soft text-text',
  success: 'border-success/25 bg-[#eefaf3] text-text dark:bg-[#132c20]',
  warning:
    'border-[#ffe29a] bg-[#fff9e6] text-text dark:border-[#5a4a1c] dark:bg-[#2c2612]',
  danger: 'border-danger/25 bg-danger-soft text-danger',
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
        'rounded-[10px] border px-3.5 py-3 text-sm leading-6',
        tones[tone],
        className,
      )}
    >
      {title ? <p className='font-medium'>{title}</p> : null}
      {children ? (
        <div className={title ? 'mt-0.5 text-text-muted' : undefined}>
          {children}
        </div>
      ) : null}
      {action ? <div className='mt-2'>{action}</div> : null}
    </div>
  )
}
