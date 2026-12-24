import { useSearchParams } from 'react-router-dom'
import { Link } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/empty-state'
import { Input } from '@/components/ui/input'
import {
  CATEGORY_BY_SLUG,
  CATEGORY_SLUGS,
  TEMPLATE_CATEGORIES,
  TEMPLATES,
  templateCardCount,
  type TemplateCategory,
} from '@/features/templates/catalog'

function matchesQuery(
  template: (typeof TEMPLATES)[number],
  query: string,
) {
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
    <div className='mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-14'>
      <div className='max-w-2xl'>
        <p className='text-[10px] font-bold uppercase tracking-[0.16em] text-text-muted'>
          Templates
        </p>
        <h1 className='mt-2 text-3xl font-semibold tracking-tight text-text sm:text-4xl'>
          Start with a ready-shaped board
        </h1>
        <p className='mt-3 text-sm leading-6 text-text-muted'>
          Choose a template for your team, sprint, study plan or personal week.
          Each one creates real columns and starter cards in your workspace.
        </p>
      </div>

      <div className='mt-8 flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 sm:p-5'>
        <div className='max-w-md'>
          <Input
            label='Search templates'
            type='search'
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder='Search by name, column or card'
          />
        </div>

        <div>
          <p className='mb-2 text-[11px] font-semibold uppercase tracking-wider text-text-muted'>
            Category
          </p>
          <div className='flex flex-wrap gap-2'>
            <button
              type='button'
              aria-pressed={activeCategory === null}
              onClick={() => setCategory(null)}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 ${
                activeCategory === null
                  ? 'border-accent bg-accent-soft text-accent'
                  : 'border-border bg-surface text-text-muted hover:text-text'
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
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30 ${
                  activeCategory === category
                    ? 'border-accent bg-accent-soft text-accent'
                    : 'border-border bg-surface text-text-muted hover:text-text'
                }`}
              >
                {category}
              </button>
            ))}
          </div>
        </div>

        <div className='flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-text-muted'>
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
            icon='⌕'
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
              className='group flex flex-col rounded-2xl border border-border bg-surface p-5 transition hover:-translate-y-0.5 hover:border-border-strong hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/30'
            >
              <div className='flex items-center justify-between gap-2'>
                <Badge tone='accent'>{template.category}</Badge>
                {template.featured ? (
                  <Badge tone='neutral'>Featured</Badge>
                ) : null}
              </div>
              <h2 className='mt-3 text-base font-semibold tracking-tight text-text group-hover:text-accent'>
                {template.name}
              </h2>
              <p className='mt-1.5 flex-1 text-sm leading-6 text-text-muted'>
                {template.description}
              </p>
              <div className='mt-4 flex flex-wrap gap-1.5'>
                {template.columns.map((column) => (
                  <span
                    key={column.title}
                    className='rounded-md bg-surface-sunken px-2 py-0.5 text-[10px] font-medium text-text-muted'
                  >
                    {column.title}
                  </span>
                ))}
              </div>
              <p className='mt-4 text-xs text-text-muted'>
                {template.columns.length} columns ·{' '}
                {templateCardCount(template)} cards
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
