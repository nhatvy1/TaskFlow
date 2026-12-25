import { forwardRef, useState, type InputHTMLAttributes } from 'react'
import { useTranslation } from 'react-i18next'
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
    const { t } = useTranslation()
    const [visible, setVisible] = useState(false)
    const inputId = id ?? name ?? label.toLowerCase().replace(/\s+/g, '-')
    const messageId = `${inputId}-message`
    const hasMessage = Boolean(error) || Boolean(hint)

    return (
      <div>
        <label
          htmlFor={inputId}
          className='mb-1.5 block text-[13px] font-medium leading-[18px] text-text'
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
              'h-10 w-full rounded-[10px] border border-border bg-surface px-3 pr-16 text-sm text-text outline-none transition placeholder:text-text-muted/60 focus:border-accent focus:ring-4 focus:ring-accent/15',
              error && 'border-danger focus:border-danger focus:ring-danger/15',
              className,
            )}
            {...props}
          />
          <button
            type='button'
            onClick={() => setVisible((value) => !value)}
            aria-label={
              visible ? t('password.hideLabel') : t('password.showLabel')
            }
            aria-pressed={visible}
            className='absolute right-1 top-1 h-8 rounded-lg px-2 text-xs font-medium text-text-muted transition hover:bg-surface-sunken hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/35'
          >
            {visible ? t('password.hide') : t('password.show')}
          </button>
        </div>
        {error ? (
          <span
            id={messageId}
            className='mt-1.5 block text-xs font-medium text-danger'
          >
            {error}
          </span>
        ) : hint ? (
          <span
            id={messageId}
            className='mt-1.5 block text-xs leading-5 text-text-muted'
          >
            {hint}
          </span>
        ) : null}
      </div>
    )
  },
)
