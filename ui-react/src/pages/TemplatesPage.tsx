import { useSearchParams } from 'react-router-dom'
import { Link } from 'react-router-dom'
import { BrandMarkScene } from '@/components/marketing/brand-mark-scene'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import { SearchIcon } from '@/components/ui/icons'
import {
  CATEGORY_BY_SLUG,
  CATEGORY_SLUGS,
  TEMPLATE_CATEGORIES,
  TEMPLATES,
  templateCardCount,
  type TemplateCategory,
} from '@/features/templates/catalog'

function matchesQuery(template: (typeof TEMPLATES)[number], query: string) {
  const haystack = [
    template.name,
    template.description,
    template.category,
    ...template.columns.map((column) => column.title),
    ...template.columns.flatMap((column) =>
      column.tasks.map((task) => task.title),
    ),
  ]
    .join(' ')
    .toLowerCase()

  return haystack.includes(query)
}

export function TemplatesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('q') ?? ''
  const categoryParam = searchParams.get('category') ?? ''
  const activeCategory = CATEGORY_BY_SLUG[categoryParam] ?? null
  const normalizedQuery = query.trim().toLowerCase()

  function updateParams(update: (next: URLSearchParams) => void) {
    const next = new URLSearchParams(searchParams)
    update(next)
    setSearchParams(next, { replace: true })
  }

  function setQuery(value: string) {
    updateParams((next) => {
      if (value) {
        next.set('q', value)
      } else {
        next.delete('q')
      }
    })
  }

  function setCategory(category: TemplateCategory | null) {
    updateParams((next) => {
      if (category) {
        next.set('category', CATEGORY_SLUGS[category])
      } else {
        next.delete('category')
      }
    })
  }

  function clearFilters() {
    setSearchParams({}, { replace: true })
  }

  const filtered = TEMPLATES.filter((template) => {
    const categoryMatch =
      !activeCategory || template.category === activeCategory
    const queryMatch =
      !normalizedQuery || matchesQuery(template, normalizedQuery)
    return categoryMatch && queryMatch
  })

  return (
    <div className='mx-auto w-full max-w-6xl px-4 pb-16 pt-10 sm:px-6 lg:px-8'>
      <div className='flex items-start justify-between gap-6'>
        <div className='max-w-3xl'>
          <span className='inline-flex items-center gap-2 text-[13px] font-medium text-text-muted'>
            <span className='h-1.5 w-1.5 rounded-full bg-accent' />
            Templates
          </span>
          <h1 className='mt-3 max-w-[18ch] text-[clamp(2rem,4.4vw,3rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-text'>
            Start with a ready-shaped board
          </h1>
          <p className='mt-3 max-w-xl text-base leading-7 text-text-muted'>
            Choose a template for your team, sprint, study plan or personal
            week. Each one creates real columns and starter cards in your
            workspace.
          </p>
        </div>
        <BrandMarkScene className='hidden h-36 w-36 shrink-0 sm:block lg:h-44 lg:w-44' />
      </div>

      <div className='mt-8 rounded-[16px] border border-border bg-surface p-4 shadow-[0_1px_2px_rgba(0,0,0,0.03)] sm:p-5'>
        <div className='max-w-xl'>
          <Input
            label='Search templates'
            type='search'
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder='Search by name, column or card'
          />
        </div>

        <div className='mt-4'>
          <p className='mb-2 text-[13px] font-medium text-text'>
            Filter by category
          </p>
          <div className='flex flex-wrap gap-2'>
            <button
              type='button'
              aria-pressed={activeCategory === null}
              onClick={() => setCategory(null)}
              className={`h-9 rounded-[10px] border px-3.5 text-[13px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
                activeCategory === null
                  ? 'border-accent bg-accent text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                  : 'border-border bg-surface text-text-muted hover:bg-surface-sunken hover:text-text'
              }`}
            >
              All categories
            </button>
            {TEMPLATE_CATEGORIES.map((category) => (
              <button
                key={category}
                type='button'
                aria-pressed={activeCategory === category}
                onClick={() => setCategory(category)}
                className={`h-9 rounded-[10px] border px-3.5 text-[13px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40 ${
                  activeCategory === category
                    ? 'border-accent bg-accent text-white shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                    : 'border-border bg-surface text-text-muted hover:bg-surface-sunken hover:text-text'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        <div className='mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3.5 text-[13px] text-text-muted'>
          <p aria-live='polite'>
            Showing {filtered.length} of {TEMPLATES.length} templates
            {activeCategory ? ` in ${activeCategory}` : ''}
            {query.trim() ? ` for “${query.trim()}”` : ''}.
          </p>
          {activeCategory || query ? (
            <Button variant='ghost' size='sm' onClick={clearFilters}>
              Clear filters
            </Button>
          ) : null}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className='mt-8'>
          <EmptyState
            icon={<SearchIcon className='h-5 w-5' />}
            title='No templates match those filters'
            description='Try a broader search or choose another category to see more boards.'
            action={
              <Button variant='secondary' onClick={clearFilters}>
                Clear filters
              </Button>
            }
          />
        </div>
      ) : (
        <div className='mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
          {filtered.map((template) => (
            <Link
              key={template.slug}
              to={`/templates/${template.slug}`}
              data-tilt
              className='tilt-card group relative flex flex-col overflow-hidden rounded-[16px] border border-border bg-surface p-2.5 shadow-[0_1px_2px_rgba(0,0,0,0.03)] hover:shadow-[0_16px_34px_-16px_rgba(0,0,0,0.26)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/40'
            >
              <div
                aria-hidden='true'
                className='rounded-[12px] bg-surface-sunken p-3'
              >
                <div className='mb-2 flex items-center justify-between px-0.5'>
                  <span className='text-[10px] font-medium text-text-muted'>
                    Board preview
                  </span>
                  <span className='flex gap-1'>
                    <span className='h-1.5 w-1.5 rounded-full bg-border-strong' />
                    <span className='h-1.5 w-1.5 rounded-full bg-border-strong' />
                  </span>
                </div>
                <div className='grid grid-cols-3 gap-2'>
                  {template.columns.slice(0, 3).map((column) => (
                    <div
                      key={column.title}
                      className='rounded-[10px] bg-surface p-2 shadow-[0_1px_1px_rgba(0,0,0,0.04)] ring-1 ring-black/[0.04] dark:ring-white/[0.06]'
                    >
                      <p className='truncate text-[10px] font-medium text-text'>
                        {column.title}
                      </p>
                      <div className='mt-2 space-y-1.5'>
                        {column.tasks.slice(0, 2).map((task, taskIndex) => (
                          <div
                            key={task.title}
                            className='rounded-md border border-border p-1.5'
                          >
                            <span
                              className={`block h-1.5 w-5 rounded-full ${
                                taskIndex === 0
                                  ? 'bg-[#B7DCFF]'
                                  : 'bg-[#FFEFA8]'
                              }`}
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
                <div className='flex items-center justify-between gap-2'>
                  <Badge tone='accent'>{template.category}</Badge>
                  {template.featured ? (
                    <Badge tone='neutral'>Featured</Badge>
                  ) : null}
                </div>
                <h2 className='mt-2.5 text-base font-medium tracking-[-0.01em] text-text group-hover:text-accent'>
                  {template.name}
                </h2>
                <p className='mt-1 flex-1 text-[13px] leading-5 text-text-muted'>
                  {template.description}
                </p>
                <div className='mt-3.5 flex flex-wrap gap-1.5'>
                  {template.columns.map((column) => (
                    <span
                      key={column.title}
                      className='rounded-md bg-surface-sunken px-2 py-0.5 text-[11px] font-medium text-text-muted'
                    >
                      {column.title}
                    </span>
                  ))}
                </div>
                <p className='mt-3.5 text-xs font-medium text-text-muted'>
                  {template.columns.length} columns ·{' '}
                  {templateCardCount(template)} cards
                </p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
