import { forwardRef, useState, type InputHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export interface PasswordInputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type'
> {
  label: string
  hint?: string
  error?: string | null
}

export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  function PasswordInput(
    { label, hint, error, className, id, name, ...props },
    ref,
  ) {
    const [visible, setVisible] = useState(false)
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
        <div className='relative'>
          <input
            ref={ref}
            id={inputId}
            name={name}
            type={visible ? 'text' : 'password'}
            aria-invalid={Boolean(error)}
            aria-describedby={hasMessage ? messageId : undefined}
            className={cn(
              'h-10 w-full rounded-lg border border-border bg-surface px-3 pr-16 text-sm text-text outline-none transition placeholder:text-text-muted/70 focus:border-accent focus:ring-2 focus:ring-accent/20',
              error && 'border-danger focus:border-danger focus:ring-danger/20',
              className,
            )}
            {...props}
          />
          <button
            type='button'
            onClick={() => setVisible((value) => !value)}
            aria-label={visible ? 'Hide password' : 'Show password'}
            aria-pressed={visible}
            className='absolute right-1 top-1 h-8 rounded-md px-2 text-xs font-semibold text-text-muted transition hover:bg-surface-sunken hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30'
          >
            {visible ? 'Hide' : 'Show'}
          </button>
        </div>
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
  },
)
