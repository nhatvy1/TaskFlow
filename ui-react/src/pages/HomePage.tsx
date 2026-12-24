import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { HeroBoard } from '@/components/marketing/hero-board'
import { HeroScene } from '@/components/marketing/hero-scene'
import { CtaAurora } from '@/components/marketing/cta-aurora'
import { NodeNetwork } from '@/components/marketing/node-network'
import { PipelineScroll } from '@/components/marketing/pipeline-scroll'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import {
  GripVerticalIcon,
  RefreshIcon,
  ShareIcon,
  SparklesIcon,
} from '@/components/ui/icons'
import { TEMPLATES, templateCardCount } from '@/features/templates/catalog'
import { getErrorMessage } from '@/lib/errors'
import { useAuth } from '@/providers/AuthProvider'

const features = [
  {
    icon: RefreshIcon,
    title: 'Boards that stay in sync',
    description:
      'Changes stream over Socket.IO so everyone looking at a board sees new cards, columns and moves as they happen.',
  },
  {
    icon: GripVerticalIcon,
    title: 'Drag, drop, done',
    description:
      'Reorder columns and move cards between lists with optimistic updates and conflict detection when two people edit at once.',
  },
  {
    icon: ShareIcon,
    title: 'Share by username',
    description:
      'Invite teammates to a board by username and manage their access from the share dialog or Members page.',
  },
  {
    icon: SparklesIcon,
    title: 'Start from a template',
    description:
      'Create a ready-made board with columns and starter cards for launches, sprints, study plans and more.',
  },
]

const previewColumns = [
  ['Backlog', ['bg-[#B7DCFF]', 'bg-[#FFEFA8]']],
  ['In progress', ['bg-[#FFEFA8]', 'bg-[#FFCCD2]']],
  ['Done', ['bg-[#B7DCFF]', 'bg-[#DCEFE3]']],
] as const

export function HomePage() {
  const { user, isReady, login } = useAuth()
  const navigate = useNavigate()
  const [demoPending, setDemoPending] = useState(false)
  const [demoError, setDemoError] = useState<string | null>(null)

  async function handleDemoLogin() {
    setDemoError(null)
    setDemoPending(true)

    try {
      await login('alice', 'password123')
      navigate('/workspaces')
    } catch (err) {
      setDemoError(
        getErrorMessage(
          err,
          'Could not sign in to the demo account. Make sure the API is running and seeded.',
        ),
      )
    } finally {
      setDemoPending(false)
    }
  }

  const featuredTemplates = TEMPLATES.filter(
    (template) => template.featured,
  ).slice(0, 3)

  return (
    <div className='bg-white dark:bg-canvas'>
      <section className='relative isolate overflow-hidden'>
        <div
          aria-hidden='true'
          className='hero-aurora pointer-events-none absolute inset-x-0 top-0 h-[560px] sm:h-[720px]'
        />
        <HeroScene className='hero-scene pointer-events-none absolute inset-x-0 top-0 h-[520px] sm:h-[680px]' />

        <div className='relative z-10 mx-auto w-full max-w-6xl px-4 pb-10 pt-12 sm:px-6 sm:pb-14 sm:pt-20'>
          <div className='hero-rise'>
            <span className='inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1.5 text-[13px] font-medium text-text-muted'>
              <span className='live-dot h-1.5 w-1.5 rounded-full bg-accent' />
              Realtime kanban boards
            </span>
          </div>

          <h1 className='hero-rise hero-rise-1 mt-6 max-w-[13ch] text-[clamp(2.9rem,7vw,4.9rem)] font-semibold leading-[0.98] tracking-[-0.045em] text-text'>
            Move work forward, together.
          </h1>

          <div className='hero-rise hero-rise-2 mt-7 grid gap-7 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end'>
            <div className='max-w-xl'>
              <p className='text-lg leading-8 text-text-muted'>
                Pipeline is a focused kanban board with live updates, drag and
                drop columns and simple board sharing. Open the demo to try a
                seeded board right away.
              </p>

              {demoError ? (
                <Callout tone='danger' className='mt-4'>
                  {demoError}
                </Callout>
              ) : null}
              {!isReady || !user ? (
                <p className='mt-3 text-[13px] text-text-muted'>
                  Demo credentials: alice / password123. No sign-up required.
                </p>
              ) : null}
            </div>

            <div className='flex flex-wrap items-center gap-3 lg:justify-end'>
              {isReady && user ? (
                <Link
                  to='/workspaces'
                  className='inline-flex h-11 items-center justify-center rounded-[10px] bg-accent px-5 text-sm font-medium text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)] transition hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 focus-visible:ring-offset-2 dark:text-[#07172b]'
                >
                  Open your workspaces
                </Link>
              ) : (
                <>
                  <Button
                    onClick={handleDemoLogin}
                    loading={demoPending}
                    disabled={!isReady || demoPending}
                    className='h-11 px-5 text-sm'
                  >
                    Try the demo account
                  </Button>
                  <Link
                    to='/register'
                    className='inline-flex h-11 items-center justify-center rounded-[10px] border border-border bg-surface px-5 text-sm font-medium text-text shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'
                  >
                    Create an account
                  </Link>
                </>
              )}
              <Link
                to='/templates'
                className='inline-flex h-11 items-center justify-center px-2 text-sm font-medium text-accent underline-offset-4 transition hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'
              >
                Browse templates
              </Link>
            </div>
          </div>
        </div>

        <div className='relative z-10 mx-auto w-full max-w-[1280px] px-4 pb-6 sm:px-6'>
          <figure className='hero-rise hero-rise-3 relative z-10'>
            <figcaption className='sr-only'>
              Preview of a Pipeline board with Backlog, In progress and Done
              columns, priority labels and live collaborator cursor
            </figcaption>
            <HeroBoard />
          </figure>
        </div>
      </section>

      <section
        aria-labelledby='features-heading'
        className='mt-16 border-y border-border bg-surface-sunken py-16 sm:mt-24 sm:py-20'
      >
        <div className='mx-auto w-full max-w-6xl px-4 sm:px-6'>
          <div className='grid gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:items-end'>
            <h2
              id='features-heading'
              className='max-w-[17ch] text-[clamp(1.9rem,3.6vw,2.75rem)] font-semibold leading-[1.05] tracking-[-0.035em] text-text'
            >
              Everything a small team needs on one board
            </h2>
            <p className='max-w-md text-base leading-7 text-text-muted lg:justify-self-end'>
              No inflated counters or made-up reviews. Just the workflows built
              into this project, ready to use.
            </p>
          </div>

          <div className='mt-11 grid gap-x-10 gap-y-8 sm:grid-cols-2'>
            {features.map((feature) => {
              const FeatureIcon = feature.icon

              return (
                <article key={feature.title} className='flex gap-3.5'>
                  <span className='grid h-10 w-10 shrink-0 place-items-center rounded-[10px] border border-border bg-surface text-accent shadow-[0_1px_2px_rgba(0,0,0,0.04)]'>
                    <FeatureIcon className='h-[18px] w-[18px]' />
                  </span>
                  <div>
                    <h3 className='text-base font-medium tracking-[-0.01em] text-text'>
                      {feature.title}
                    </h3>
                    <p className='mt-1 max-w-md text-sm leading-6 text-text-muted'>
                      {feature.description}
                    </p>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </section>

      <PipelineScroll />

      <section
        aria-labelledby='templates-heading'
        className='mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-20'
      >
        <div className='flex flex-col justify-between gap-4 sm:flex-row sm:items-end'>
          <div className='max-w-2xl'>
            <h2
              id='templates-heading'
              className='text-[clamp(1.9rem,3.6vw,2.75rem)] font-semibold leading-[1.05] tracking-[-0.035em] text-text'
            >
              Start with a board that is already shaped
            </h2>
            <p className='mt-3 max-w-xl text-base leading-7 text-text-muted'>
              Pick a template, name it and Pipeline creates the columns and
              starter cards for you.
            </p>
          </div>
          <Link
            to='/templates'
            className='shrink-0 text-sm font-medium text-accent underline-offset-4 hover:underline'
          >
            Browse all templates
          </Link>
        </div>

        <div className='mt-9 grid gap-4 md:grid-cols-3'>
          {featuredTemplates.map((template) => (
            <Link
              key={template.slug}
              to={`/templates/${template.slug}`}
              data-tilt
              className='tilt-card group relative flex flex-col overflow-hidden rounded-[16px] border border-border bg-surface p-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:shadow-[0_16px_34px_-16px_rgba(0,0,0,0.26)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'
            >
              <div className='rounded-[12px] bg-surface-sunken p-3'>
                <div className='mb-2 flex items-center justify-between px-0.5'>
                  <span className='h-1.5 w-10 rounded-full bg-border-strong' />
                  <span className='flex gap-1'>
                    <span className='h-1.5 w-1.5 rounded-full bg-border-strong' />
                    <span className='h-1.5 w-1.5 rounded-full bg-border-strong' />
                  </span>
                </div>
                <div className='grid grid-cols-3 gap-2'>
                  {previewColumns.map(([columnTitle, dots]) => (
                    <div
                      key={columnTitle}
                      className='rounded-[10px] bg-surface p-2 shadow-[0_1px_1px_rgba(0,0,0,0.04)] ring-1 ring-black/[0.03] dark:ring-white/[0.06]'
                    >
                      <p className='truncate text-[9px] font-medium text-text-muted'>
                        {columnTitle}
                      </p>
                      <div className='mt-1.5 space-y-1.5'>
                        {dots.map((dot) => (
                          <div
                            key={dot}
                            className='rounded-md border border-border p-1.5'
                          >
                            <span
                              className={`block h-1.5 w-6 rounded-full ${dot}`}
                            />
                            <span className='mt-1 block h-1 w-full rounded-full bg-surface-sunken' />
                            <span className='mt-0.5 block h-1 w-2/3 rounded-full bg-surface-sunken' />
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className='flex flex-1 flex-col px-3 pb-3 pt-4'>
                <Badge tone='accent' className='self-start'>
                  {template.category}
                </Badge>
                <h3 className='mt-2.5 text-lg font-medium tracking-[-0.015em] text-text group-hover:text-accent'>
                  {template.name}
                </h3>
                <p className='mt-1 flex-1 text-sm leading-6 text-text-muted'>
                  {template.description}
                </p>
                <p className='mt-4 text-xs font-medium text-text-muted'>
                  {template.columns.length} columns ·{' '}
                  {templateCardCount(template)} cards
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className='mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6 sm:pb-20'>
        <div className='relative isolate overflow-hidden rounded-[24px] bg-[#0083FF] px-6 py-11 text-white sm:px-10 sm:py-14'>
          <div
            aria-hidden='true'
            className='cta-aurora-fallback pointer-events-none absolute inset-0'
          />
          <CtaAurora />
          <NodeNetwork />
          <div
            aria-hidden='true'
            className='pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full border-[26px] border-white/15'
          />
          <div
            aria-hidden='true'
            className='pointer-events-none absolute -bottom-24 left-[8%] h-48 w-48 rounded-full bg-white/10'
          />
          <div className='relative z-10 flex flex-col items-start justify-between gap-7 lg:flex-row lg:items-center'>
            <div className='max-w-2xl'>
              <h2 className='text-[clamp(1.9rem,3.6vw,2.75rem)] font-semibold leading-[1.05] tracking-[-0.035em] text-white'>
                Ready to open a board?
              </h2>
              <p className='mt-3 max-w-lg text-base leading-7 text-white/85'>
                Try the demo account, or create an account and start from a
                blank board or template.
              </p>
            </div>
            <div className='flex flex-wrap gap-2.5'>
              {user ? (
                <Link
                  to='/workspaces'
                  className='inline-flex h-11 items-center justify-center rounded-[10px] bg-white px-5 text-sm font-medium text-[#0a0a0a] shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60'
                >
                  Open workspaces
                </Link>
              ) : (
                <>
                  <Link
                    to='/register'
                    className='inline-flex h-11 items-center justify-center rounded-[10px] bg-white px-5 text-sm font-medium text-[#0a0a0a] shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60'
                  >
                    Create an account
                  </Link>
                  <Link
                    to='/login'
                    className='inline-flex h-11 items-center justify-center rounded-[10px] border border-white/45 px-5 text-sm font-medium text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60'
                  >
                    Sign in
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
