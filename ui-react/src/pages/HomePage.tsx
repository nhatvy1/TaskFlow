import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Callout } from '@/components/ui/callout'
import { TEMPLATES, templateCardCount } from '@/features/templates/catalog'
import { getErrorMessage } from '@/lib/errors'
import { useAuth } from '@/providers/AuthProvider'

const features = [
  {
    icon: '⟳',
    title: 'Boards that stay in sync',
    description:
      'Changes stream over Socket.IO so everyone looking at a board sees new cards, columns and moves as they happen.',
  },
  {
    icon: '↕',
    title: 'Drag, drop, done',
    description:
      'Reorder columns and move cards between lists with optimistic updates and conflict detection when two people edit at once.',
  },
  {
    icon: '◉',
    title: 'Share by username',
    description:
      'Invite teammates to a board by username and manage their access from the share dialog or Members page.',
  },
  {
    icon: '◈',
    title: 'Start from a template',
    description:
      'Create a ready-made board with columns and starter cards for launches, sprints, study plans and more.',
  },
]

const previewColumns = [
  {
    title: 'To do',
    cards: ['Collect incoming requests', 'Break work into small cards'],
  },
  {
    title: 'In progress',
    cards: ['Focus on the current card', 'Share progress updates'],
  },
  {
    title: 'Done',
    cards: ['Review completed work'],
  },
]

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
    <div className='mx-auto w-full max-w-6xl px-4 sm:px-6'>
      <section className='grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]'>
        <div>
          <p className='inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-text-muted'>
            <span
              aria-hidden='true'
              className='h-1.5 w-1.5 rounded-full bg-success'
            />
            Realtime kanban boards
          </p>
          <h1 className='mt-5 text-4xl font-semibold leading-[1.1] tracking-tight text-text sm:text-5xl'>
            Move work forward, together.
          </h1>
          <p className='mt-5 max-w-xl text-base leading-7 text-text-muted'>
            Pipeline is a focused kanban board with live updates, drag and drop
            columns and simple board sharing. Open the demo to try a seeded
            board right away.
          </p>

          <div className='mt-7 flex flex-wrap items-center gap-3'>
            {isReady && user ? (
              <Link
                to='/workspaces'
                className='inline-flex h-11 items-center justify-center rounded-lg bg-accent px-5 text-sm font-semibold text-white transition hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 dark:text-canvas'
              >
                Open your workspaces
              </Link>
            ) : (
              <>
                <Button
                  size='md'
                  onClick={handleDemoLogin}
                  loading={demoPending}
                  disabled={!isReady || demoPending}
                  className='h-11 px-5'
                >
                  Try the demo account
                </Button>
                <Link
                  to='/register'
                  className='inline-flex h-11 items-center justify-center rounded-lg border border-border bg-surface px-5 text-sm font-semibold text-text transition hover:border-border-strong hover:bg-surface-sunken focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30'
                >
                  Create an account
                </Link>
              </>
            )}
            <Link
              to='/templates'
              className='inline-flex h-11 items-center justify-center rounded-lg px-3 text-sm font-semibold text-text-muted transition hover:text-text focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30'
            >
              Browse templates →
            </Link>
          </div>

          {demoError ? (
            <Callout tone='danger' className='mt-4 max-w-lg'>
              {demoError}
            </Callout>
          ) : null}
          <p className='mt-3 text-xs text-text-muted'>
            Demo credentials: alice / password123 — no sign-up required.
          </p>
        </div>

        <figure className='rounded-2xl border border-border bg-surface p-4 shadow-[0_24px_60px_rgba(20,20,18,0.10)] sm:p-5'>
          <figcaption className='sr-only'>
            Preview of a Pipeline board with three columns
          </figcaption>
          <div
            aria-hidden='true'
            className='mb-4 flex items-center justify-between gap-3'
          >
            <div className='flex items-center gap-2'>
              <span className='h-2.5 w-2.5 rounded-full bg-danger/70' />
              <span className='h-2.5 w-2.5 rounded-full bg-warning/70' />
              <span className='h-2.5 w-2.5 rounded-full bg-success/70' />
            </div>
            <span className='rounded-md border border-border bg-surface-sunken px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-text-muted'>
              Product launch
            </span>
          </div>
          <div className='grid grid-cols-3 gap-2 sm:gap-3'>
            {previewColumns.map((column, columnIndex) => (
              <div
                key={column.title}
                className='rounded-xl border border-border bg-surface-sunken/70 p-2 sm:p-3'
              >
                <div className='flex items-center justify-between gap-1'>
                  <p className='truncate text-[11px] font-semibold text-text sm:text-xs'>
                    {column.title}
                  </p>
                  <span className='text-[10px] text-text-muted'>
                    {column.cards.length}
                  </span>
                </div>
                <div className='mt-2 space-y-2'>
                  {column.cards.map((card, cardIndex) => (
                    <div
                      key={card}
                      className='rounded-lg border border-border bg-surface p-2 shadow-sm'
                    >
                      <span
                        className={`mb-1.5 block h-1.5 w-8 rounded-full ${
                          columnIndex === 1
                            ? 'bg-accent/60'
                            : columnIndex === 2
                              ? 'bg-success/60'
                              : 'bg-border-strong'
                        }`}
                      />
                      <p className='text-[10px] leading-4 text-text sm:text-[11px]'>
                        {card}
                      </p>
                      <div className='mt-2 flex items-center justify-between'>
                        <span className='h-3 w-3 rounded-full bg-accent-soft' />
                        <span className='text-[9px] text-text-muted'>
                          {cardIndex + 1}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </figure>
      </section>

      <section aria-labelledby='features-heading' className='py-10 sm:py-14'>
        <div className='max-w-2xl'>
          <p className='text-[10px] font-bold uppercase tracking-[0.16em] text-text-muted'>
            Features
          </p>
          <h2
            id='features-heading'
            className='mt-2 text-2xl font-semibold tracking-tight text-text sm:text-3xl'
          >
            Everything a small team needs on one board
          </h2>
          <p className='mt-2 text-sm leading-6 text-text-muted'>
            No inflated counters or made-up reviews — just the workflows built
            into this project.
          </p>
        </div>

        <div className='mt-7 grid gap-4 sm:grid-cols-2'>
          {features.map((feature) => (
            <article
              key={feature.title}
              className='rounded-2xl border border-border bg-surface p-5'
            >
              <span className='grid h-10 w-10 place-items-center rounded-xl bg-accent-soft text-lg font-bold text-accent'>
                <span aria-hidden='true'>{feature.icon}</span>
              </span>
              <h3 className='mt-4 text-base font-semibold text-text'>
                {feature.title}
              </h3>
              <p className='mt-1.5 text-sm leading-6 text-text-muted'>
                {feature.description}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby='templates-heading' className='py-10 sm:py-14'>
        <div className='flex flex-col justify-between gap-4 sm:flex-row sm:items-end'>
          <div className='max-w-2xl'>
            <p className='text-[10px] font-bold uppercase tracking-[0.16em] text-text-muted'>
              Templates
            </p>
            <h2
              id='templates-heading'
              className='mt-2 text-2xl font-semibold tracking-tight text-text sm:text-3xl'
            >
              Start with a board that is already shaped
            </h2>
            <p className='mt-2 text-sm leading-6 text-text-muted'>
              Pick a template, name it and Pipeline creates the columns and
              starter cards for you.
            </p>
          </div>
          <Link
            to='/templates'
            className='text-sm font-semibold text-accent underline-offset-2 hover:underline'
          >
            Browse all templates
          </Link>
        </div>

        <div className='mt-7 grid gap-4 md:grid-cols-3'>
          {featuredTemplates.map((template) => (
            <Link
              key={template.slug}
              to={`/templates/${template.slug}`}
              className='group rounded-2xl border border-border bg-surface p-5 transition hover:-translate-y-0.5 hover:border-border-strong hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30'
            >
              <Badge tone='accent'>{template.category}</Badge>
              <h3 className='mt-3 text-base font-semibold text-text group-hover:text-accent'>
                {template.name}
              </h3>
              <p className='mt-1.5 text-sm leading-6 text-text-muted'>
                {template.description}
              </p>
              <p className='mt-4 text-xs text-text-muted'>
                {template.columns.length} columns ·{' '}
                {templateCardCount(template)} cards
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section className='my-10 rounded-2xl border border-border bg-surface p-6 sm:my-14 sm:p-8'>
        <div className='flex flex-col items-start justify-between gap-5 sm:flex-row sm:items-center'>
          <div>
            <h2 className='text-xl font-semibold tracking-tight text-text sm:text-2xl'>
              Ready to open a board?
            </h2>
            <p className='mt-1 text-sm leading-6 text-text-muted'>
              Try the demo account, or create an account and start from a blank
              board or template.
            </p>
          </div>
          <div className='flex flex-wrap gap-2'>
            {user ? (
              <Link
                to='/workspaces'
                className='inline-flex h-10 items-center justify-center rounded-lg bg-accent px-4 text-sm font-semibold text-white dark:text-canvas'
              >
                Open workspaces
              </Link>
            ) : (
              <>
                <Link
                  to='/register'
                  className='inline-flex h-10 items-center justify-center rounded-lg bg-accent px-4 text-sm font-semibold text-white transition hover:bg-accent-hover dark:text-canvas'
                >
                  Create an account
                </Link>
                <Link
                  to='/login'
                  className='inline-flex h-10 items-center justify-center rounded-lg border border-border bg-surface px-4 text-sm font-semibold text-text transition hover:bg-surface-sunken'
                >
                  Sign in
                </Link>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
