import { useTranslation } from 'react-i18next'
import { Link, Outlet } from 'react-router-dom'
import { LanguageToggle } from '@/components/layout/language-toggle'
import { ThemeToggle } from '@/components/theme/theme-toggle'
import { TaskFlowLogo } from '@/components/ui/brand-mark'
import { SparklesIcon } from '@/components/ui/icons'

const previewColumns = [
  {
    titleKey: 'authLayout.columns.backlog',
    cards: [
      {
        priorityKey: 'authLayout.priority.low',
        tone: 'bg-[#B7DCFF] text-[#0040B8]',
        titleKey: 'authLayout.cards.outlineLaunchGoals',
        metaKey: 'authLayout.meta.twoComments',
      },
      {
        priorityKey: 'authLayout.priority.medium',
        tone: 'bg-[#FFEFA8] text-[#8C4A00]',
        titleKey: 'authLayout.cards.collectBetaFeedback',
        metaKey: 'authLayout.meta.since12Sep',
      },
    ],
  },
  {
    titleKey: 'authLayout.columns.inProgress',
    cards: [
      {
        priorityKey: 'authLayout.priority.high',
        tone: 'bg-[#FFD6A8] text-[#A32D00]',
        titleKey: 'authLayout.cards.writeReleaseNotes',
        metaKey: 'authLayout.meta.inReview',
      },
    ],
  },
  {
    titleKey: 'authLayout.columns.done',
    cards: [
      {
        priorityKey: 'authLayout.priority.low',
        tone: 'bg-[#B7DCFF] text-[#0040B8]',
        titleKey: 'authLayout.cards.publishRoadmap',
        metaKey: 'authLayout.meta.completed',
      },
      {
        priorityKey: 'authLayout.priority.medium',
        tone: 'bg-[#FFEFA8] text-[#8C4A00]',
        titleKey: 'authLayout.cards.inviteTheTeam',
        metaKey: 'authLayout.meta.threeMembers',
      },
    ],
  },
]

export function AuthLayout() {
  const { t } = useTranslation('layout')

  return (
    <div className='relative min-h-screen bg-white lg:grid lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] dark:bg-canvas'>
      <aside className='relative m-3 mr-0 hidden flex-col overflow-hidden rounded-[24px] bg-[#F7F7F7] p-10 lg:flex xl:p-12 dark:bg-[#151517]'>
        <div
          aria-hidden='true'
          className='pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#E6F3FF] dark:bg-accent/10'
        />
        <div
          aria-hidden='true'
          className='pointer-events-none absolute -bottom-32 -left-20 h-72 w-72 rounded-full border-[26px] border-[#E6F3FF] dark:border-accent/10'
        />

        <Link
          to='/'
          className='relative flex w-fit items-center gap-2.5 rounded-[10px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'
        >
          <TaskFlowLogo className='h-10 w-auto text-text' />
        </Link>

        <section aria-hidden='true' className='relative my-auto py-10'>
          <span className='inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-text-muted shadow-[0_1px_2px_rgba(0,0,0,0.03)]'>
            <SparklesIcon className='h-3.5 w-3.5 text-accent' />
            {t('authLayout.badge')}
          </span>
          <h2 className='mt-5 max-w-[13ch] text-[clamp(2.5rem,3.6vw,3.5rem)] font-semibold leading-[1.03] tracking-[-0.04em] text-text'>
            {t('authLayout.heading')}
          </h2>
          <p className='mt-5 max-w-md text-base leading-7 text-text-muted'>
            {t('authLayout.description')}
          </p>

          <div className='mt-9 max-w-xl rounded-[16px] border border-border bg-surface p-3 shadow-[0_20px_50px_-28px_rgba(0,0,0,0.25)]'>
            <div className='mb-2.5 flex items-center justify-between gap-3 px-1 pt-1'>
              <div className='flex items-center gap-2'>
                <span className='text-sm font-medium text-text'>
                  {t('authLayout.boardName')}
                </span>
                <span className='inline-flex items-center gap-1 rounded-full border border-border bg-surface px-2 py-0.5 text-[10px] font-medium text-text-muted'>
                  <span className='live-dot h-1.5 w-1.5 rounded-full bg-accent' />
                  {t('labels.live')}
                </span>
              </div>
              <div className='flex -space-x-1.5'>
                <span className='grid h-6 w-6 place-items-center rounded-full border-2 border-surface bg-accent text-[9px] font-semibold text-white'>
                  A
                </span>
                <span className='grid h-6 w-6 place-items-center rounded-full border-2 border-surface bg-[#FF7A59] text-[9px] font-semibold text-white'>
                  M
                </span>
                <span className='grid h-6 w-6 place-items-center rounded-full border-2 border-surface bg-[#00A36C] text-[9px] font-semibold text-white'>
                  K
                </span>
              </div>
            </div>
            <div className='grid grid-cols-3 gap-2.5'>
              {previewColumns.map((column) => (
                <div
                  key={column.titleKey}
                  className='rounded-[14px] bg-surface-sunken p-2.5'
                >
                  <div className='flex items-center justify-between gap-1 px-0.5'>
                    <p className='truncate text-xs font-medium text-text'>
                      {t(column.titleKey)}
                    </p>
                    <span className='text-[10px] font-medium text-text-muted'>
                      {column.cards.length}
                    </span>
                  </div>
                  <div className='mt-2 space-y-2'>
                    {column.cards.map((card) => (
                      <div
                        key={card.titleKey}
                        className='rounded-[10px] bg-surface p-2.5 shadow-[0_1px_1px_rgba(0,0,0,0.05)] ring-1 ring-black/[0.04] dark:ring-white/[0.06]'
                      >
                        <span
                          className={`inline-flex rounded-md px-1.5 py-0.5 text-[10px] font-medium leading-4 ${card.tone}`}
                        >
                          {t(card.priorityKey)}
                        </span>
                        <p className='mt-1.5 text-[11px] font-medium leading-4 text-text'>
                          {t(card.titleKey)}
                        </p>
                        <p className='mt-1.5 text-[10px] text-text-muted'>
                          {t(card.metaKey)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <p className='relative text-xs text-text-muted'>
          {t('authLayout.footer')}
        </p>
      </aside>

      <main className='relative flex min-h-screen flex-col px-5 pb-10 pt-6 sm:px-8'>
        <div className='flex items-center justify-between'>
          <Link
            to='/'
            className='flex w-fit items-center gap-2.5 rounded-[10px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 lg:hidden'
          >
            <TaskFlowLogo className='h-9 w-auto text-text' />
          </Link>
          <div className='ml-auto flex items-center gap-1.5'>
            <ThemeToggle />
            <LanguageToggle />
          </div>
        </div>

        <div className='flex flex-1 items-center justify-center py-8'>
          <div className='w-full max-w-[400px]'>
            <div className='rounded-[16px] border border-border bg-surface p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04),0_24px_60px_-36px_rgba(0,0,0,0.22)] sm:p-8'>
              <Outlet />
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
