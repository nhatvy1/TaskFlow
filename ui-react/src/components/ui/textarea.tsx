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

    return (
      <label className='block' htmlFor={textareaId}>
        <span className='mb-1.5 block text-[11px] font-semibold uppercase tracking-wider text-text-muted'>
          {label}
        </span>
        <textarea
          ref={ref}
          id={textareaId}
          name={name}
          aria-invalid={Boolean(error)}
          className={cn(
            'w-full resize-none rounded-lg border border-border bg-surface px-3 py-2 text-sm leading-6 text-text outline-none transition placeholder:text-text-muted/70 focus:border-accent focus:ring-2 focus:ring-accent/20',
            error && 'border-danger focus:border-danger focus:ring-danger/20',
            className,
          )}
          {...props}
        />
        {error ? (
          <span className='mt-1 block text-xs text-danger'>{error}</span>
        ) : hint ? (
          <span className='mt-1 block text-xs text-text-muted'>{hint}</span>
        ) : null}
      </label>
    )
  },
)
