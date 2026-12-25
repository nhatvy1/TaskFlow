import { useTranslation } from 'react-i18next'
import { LANGUAGES } from '@/i18n'
import { cn } from '@/lib/cn'

export function LanguageToggle({ className }: { className?: string }) {
  const { i18n, t } = useTranslation()
  const current = i18n.resolvedLanguage ?? i18n.language

  return (
    <div
      role='group'
      aria-label={t('labels.language')}
      className={cn(
        'inline-flex h-9 shrink-0 items-center gap-0.5 rounded-[10px] border border-border bg-surface p-1 shadow-[0_1px_2px_rgba(0,0,0,0.04)]',
        className,
      )}
    >
      {LANGUAGES.map((language) => {
        const active =
          current === language.code || current.startsWith(`${language.code}-`)

        return (
          <button
            key={language.code}
            type='button'
            aria-label={language.label}
            aria-pressed={active}
            title={language.label}
            onClick={() => {
              if (!active) {
                void i18n.changeLanguage(language.code)
              }
            }}
            className={cn(
              'grid h-7 min-w-7 place-items-center rounded-[7px] px-1.5 text-[11px] font-semibold uppercase tracking-[0.02em] transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40',
              active
                ? 'bg-accent text-white shadow-[0_1px_2px_rgba(0,131,255,0.25)] dark:text-[#07172b]'
                : 'text-text-muted hover:bg-surface-sunken hover:text-text',
            )}
          >
            {language.shortLabel}
          </button>
        )
      })}
    </div>
  )
}
