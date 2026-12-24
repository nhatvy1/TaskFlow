import { forwardRef, type InputHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  hint?: string
  error?: string | null
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, className, id, name, ...props },
  ref,
) {
  const inputId = id ?? name ?? label.toLowerCase().replace(/\s+/g, '-')
  const messageId = `${inputId}-message`
  const hasMessage = Boolean(error) || Boolean(hint)

  return (
    <div>
      <label
        htmlFor={inputId}
        className='mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-text-muted'
      >
        {label}
      </label>
      <input
        ref={ref}
        id={inputId}
        name={name}
        aria-invalid={Boolean(error)}
        aria-describedby={hasMessage ? messageId : undefined}
        className={cn(
          'h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-text outline-none transition placeholder:text-text-muted/70 focus:border-accent focus:ring-2 focus:ring-accent/20',
          error && 'border-danger focus:border-danger focus:ring-danger/20',
          className,
        )}
        {...props}
      />
      {error ? (
        <span id={messageId} className='mt-1 block text-xs text-danger'>
          {error}
        </span>
      ) : hint ? (
        <span id={messageId} className='mt-1 block text-xs text-text-muted'>
          {hint}
        </span>
      ) : null}
    </div>
  )
})
