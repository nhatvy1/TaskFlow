import type { TFunction } from 'i18next'
import i18n from '@/i18n'

export const TEMPLATE_CATEGORIES = [
  'Kanban',
  'Sprint',
  'Study',
  'Personal',
] as const

export type TemplateCategory = (typeof TEMPLATE_CATEGORIES)[number]

export const CATEGORY_SLUGS: Record<TemplateCategory, string> = {
  Kanban: 'kanban',
  Sprint: 'sprint',
  Study: 'study',
  Personal: 'personal',
}

export const CATEGORY_BY_SLUG: Record<string, TemplateCategory> =
  Object.fromEntries(
    TEMPLATE_CATEGORIES.map((category) => [CATEGORY_SLUGS[category], category]),
  )

export interface TemplateTask {
  title: string
  description?: string
}

export interface TemplateColumn {
  title: string
  tasks: TemplateTask[]
}

export interface BoardTemplate {
  slug: string
  name: string
  category: TemplateCategory
  description: string
  featured: boolean
  columns: TemplateColumn[]
}

interface TemplateContent {
  name: string
  description: string
  columns: TemplateColumn[]
}

interface TemplateMeta {
  slug: string
  category: TemplateCategory
  featured: boolean
}

const TEMPLATE_META: TemplateMeta[] = [
  { slug: 'kanban-basics', category: 'Kanban', featured: true },
  { slug: 'product-launch', category: 'Kanban', featured: true },
  { slug: 'sprint-planning', category: 'Sprint', featured: true },
  { slug: 'bug-triage', category: 'Sprint', featured: false },
  { slug: 'study-planner', category: 'Study', featured: true },
  { slug: 'thesis-research', category: 'Study', featured: false },
  { slug: 'weekly-planner', category: 'Personal', featured: false },
  { slug: 'travel-planning', category: 'Personal', featured: false },
]

function templateContent(t: TFunction, slug: string): TemplateContent {
  return t(`catalog.${slug}`, {
    ns: 'templates',
    returnObjects: true,
  }) as unknown as TemplateContent
}

export function getTemplates(t: TFunction): BoardTemplate[] {
  return TEMPLATE_META.map((meta) => ({
    ...meta,
    ...templateContent(t, meta.slug),
  }))
}

export function findTemplate(
  slug: string | undefined,
  t: TFunction = i18n.t,
): BoardTemplate | undefined {
  const meta = TEMPLATE_META.find((template) => template.slug === slug)

  if (!meta) {
    return undefined
  }

  return {
    ...meta,
    ...templateContent(t, meta.slug),
  }
}

export function templateCardCount(template: BoardTemplate) {
  return template.columns.reduce(
    (total, column) => total + column.tasks.length,
    0,
  )
}
