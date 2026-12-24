import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  function IconButton({ label, className, children, ...props }, ref) {
    return (
      <button
        ref={ref}
        type='button'
        aria-label={label}
        className={cn(
          'grid h-8 w-8 place-items-center rounded-lg border border-border bg-surface text-text-muted transition hover:border-border-strong hover:bg-surface-sunken hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30',
          className,
        )}
        {...props}
      >
        {children}
      </button>
    )
  },
)
