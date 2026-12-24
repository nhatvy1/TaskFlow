import { forwardRef, type TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string
  hint?: string
  error?: string | null
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
  function Textarea(
    { label, hint, error, className, id, name, ...props },
    ref,
  ) {
    const textareaId = id ?? name ?? label.toLowerCase().replace(/\s+/g, '-')
    const messageId = `${textareaId}-message`
    const hasMessage = Boolean(error) || Boolean(hint)

    return (
      <div>
        <label
          htmlFor={textareaId}
          className='mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-text-muted'
        >
          {label}
        </label>
        <textarea
          ref={ref}
          id={textareaId}
          name={name}
          aria-invalid={Boolean(error)}
          aria-describedby={hasMessage ? messageId : undefined}
          className={cn(
            'w-full resize-none rounded-lg border border-border bg-surface px-3 py-2 text-sm leading-6 text-text outline-none transition placeholder:text-text-muted/70 focus:border-accent focus:ring-2 focus:ring-accent/20',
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
  },
)
