import { useTranslation } from 'react-i18next'

export function PageLoader({ label }: { label?: string }) {
  const { t } = useTranslation()

  return (
    <div
      role='status'
      aria-live='polite'
      className='flex min-h-[40vh] items-center justify-center gap-3 text-sm text-text-muted'
    >
      <span
        aria-hidden='true'
        className='h-5 w-5 animate-spin rounded-full border-2 border-border border-t-accent'
      />
      {label ?? t('labels.loading')}
    </div>
  )
}
