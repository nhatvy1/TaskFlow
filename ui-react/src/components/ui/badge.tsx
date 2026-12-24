import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger'

const tones: Record<BadgeTone, string> = {
  neutral: 'border-border bg-surface text-text-muted',
  accent:
    'border-transparent bg-accent-soft text-[#0066cc] dark:bg-accent-soft dark:text-[#7cc0ff]',
  success:
    'border-transparent bg-[#e3f7ec] text-[#15803d] dark:bg-[#132c20] dark:text-[#7ce3aa]',
  warning:
    'border-transparent bg-[#fff3c4] text-[#8c4a00] dark:bg-[#332e17] dark:text-[#ffd37a]',
  danger:
    'border-transparent bg-[#ffe3e6] text-[#b42335] dark:bg-danger-soft dark:text-danger',
}

export function Badge({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode
  tone?: BadgeTone
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-md border px-1.5 py-0.5 text-[13px] font-medium capitalize leading-[18px] whitespace-nowrap',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  )
}
