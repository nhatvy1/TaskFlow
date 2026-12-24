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
    TEMPLATE_CATEGORIES.map((category) => [
      CATEGORY_SLUGS[category],
      category,
    ]),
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

export const TEMPLATES: BoardTemplate[] = [
  {
    slug: 'kanban-basics',
    name: 'Kanban basics',
    category: 'Kanban',
    description:
      'A simple backlog-to-done flow for any kind of work. Great when you are starting your first board.',
    featured: true,
    columns: [
      {
        title: 'Backlog',
        tasks: [
          {
            title: 'Collect incoming requests',
            description: 'Capture ideas and asks as they arrive.',
          },
          { title: 'Clarify the next priority' },
        ],
      },
      {
        title: 'To do',
        tasks: [
          {
            title: 'Break work into small cards',
            description: 'Keep each card small enough to finish in a day.',
          },
          { title: 'Add owners and descriptions' },
        ],
      },
      {
        title: 'In progress',
        tasks: [
          { title: 'Focus on the current card' },
          { title: 'Share progress updates' },
        ],
      },
      {
        title: 'Done',
        tasks: [
          { title: 'Review completed work' },
          { title: 'Capture follow-ups' },
        ],
      },
    ],
  },
  {
    slug: 'product-launch',
    name: 'Product launch',
    category: 'Kanban',
    description:
      'Plan, build and ship a release from one shared board, from early ideas through launch review.',
    featured: true,
    columns: [
      {
        title: 'Ideas',
        tasks: [
          {
            title: 'Define the launch goal',
            description: 'Write one sentence describing what success looks like.',
          },
          { title: 'List target users and channels' },
        ],
      },
      {
        title: 'Planning',
        tasks: [
          { title: 'Draft launch checklist' },
          {
            title: 'Confirm owners and dates',
            description: 'Every card should have a clear owner.',
          },
        ],
      },
      {
        title: 'Build',
        tasks: [
          { title: 'Prepare landing page copy' },
          { title: 'Test onboarding flow' },
        ],
      },
      {
        title: 'Launch',
        tasks: [
          { title: 'Publish announcement' },
          { title: 'Review results and follow-ups' },
        ],
      },
    ],
  },
  {
    slug: 'sprint-planning',
    name: 'Sprint planning',
    category: 'Sprint',
    description:
      'Shape a sprint backlog, track work in progress and close the loop with a clean review column.',
    featured: true,
    columns: [
      {
        title: 'Sprint backlog',
        tasks: [
          { title: 'Groom top priorities' },
          {
            title: 'Estimate selected cards',
            description: 'Agree on size and acceptance notes.',
          },
        ],
      },
      {
        title: 'In progress',
        tasks: [
          { title: 'Pick the next card' },
          { title: 'Flag blockers early' },
        ],
      },
      {
        title: 'Review',
        tasks: [
          { title: 'Check acceptance criteria' },
          { title: 'Request a peer review' },
        ],
      },
      {
        title: 'Done',
        tasks: [
          { title: 'Demo completed work' },
          { title: 'Note improvements for next sprint' },
        ],
      },
    ],
  },
  {
    slug: 'bug-triage',
    name: 'Bug triage',
    category: 'Sprint',
    description:
      'Move incoming bugs from report to verified fix with a clear path and owners at every stage.',
    featured: false,
    columns: [
      {
        title: 'New',
        tasks: [
          { title: 'Reproduce the report' },
          { title: 'Capture steps and environment' },
        ],
      },
      {
        title: 'Triaged',
        tasks: [
          { title: 'Set severity and owner' },
          { title: 'Link related reports' },
        ],
      },
      {
        title: 'Fixing',
        tasks: [
          { title: 'Write a failing test' },
          { title: 'Patch and document the fix' },
        ],
      },
      {
        title: 'Verified',
        tasks: [
          { title: 'Confirm on staging' },
          { title: 'Close with release note' },
        ],
      },
    ],
  },
  {
    slug: 'study-planner',
    name: 'Study planner',
    category: 'Study',
    description:
      'Turn readings and coursework into a steady weekly rhythm of study, review and completion.',
    featured: true,
    columns: [
      {
        title: 'To read',
        tasks: [
          { title: 'List chapters and articles' },
          { title: 'Set a weekly reading goal' },
        ],
      },
      {
        title: 'Studying',
        tasks: [
          { title: 'Take structured notes' },
          { title: 'Summarize key ideas' },
        ],
      },
      {
        title: 'Review',
        tasks: [
          { title: 'Practice recall questions' },
          { title: 'Review with a study partner' },
        ],
      },
      {
        title: 'Completed',
        tasks: [
          { title: 'Archive notes' },
          { title: 'Mark the topic as understood' },
        ],
      },
    ],
  },
  {
    slug: 'thesis-research',
    name: 'Thesis research',
    category: 'Study',
    description:
      'Organize sources, notes, drafts and final checks for a long-form research project.',
    featured: false,
    columns: [
      {
        title: 'Sources',
        tasks: [
          { title: 'Collect references' },
          { title: 'Annotate key findings' },
        ],
      },
      {
        title: 'Notes',
        tasks: [
          { title: 'Group notes by theme' },
          { title: 'Draft chapter outline' },
        ],
      },
      {
        title: 'Draft',
        tasks: [
          { title: 'Write a chapter draft' },
          { title: 'Ask for feedback' },
        ],
      },
      {
        title: 'Final',
        tasks: [
          { title: 'Check citations and formatting' },
          { title: 'Submit the final copy' },
        ],
      },
    ],
  },
  {
    slug: 'weekly-planner',
    name: 'Weekly planner',
    category: 'Personal',
    description:
      'Plan the week lightly and keep today, waiting items and finished tasks in view.',
    featured: false,
    columns: [
      {
        title: 'This week',
        tasks: [
          { title: 'Pick three priorities' },
          { title: 'Block time for deep work' },
        ],
      },
      {
        title: 'Today',
        tasks: [
          { title: 'Choose the first task' },
          { title: 'Clear one small errand' },
        ],
      },
      {
        title: 'Waiting',
        tasks: [
          { title: 'Follow up on replies' },
          { title: 'Check appointments' },
        ],
      },
      {
        title: 'Done',
        tasks: [
          { title: 'Celebrate a finished task' },
          { title: 'Review what to carry over' },
        ],
      },
    ],
  },
  {
    slug: 'travel-planning',
    name: 'Travel planning',
    category: 'Personal',
    description:
      'Collect trip ideas, bookings, packing and departure checks in a single calm board.',
    featured: false,
    columns: [
      {
        title: 'Ideas',
        tasks: [
          { title: 'Shortlist destinations' },
          { title: 'Agree on dates and budget' },
        ],
      },
      {
        title: 'Booked',
        tasks: [
          { title: 'Book transport and stay' },
          { title: 'Save confirmation numbers' },
        ],
      },
      {
        title: 'Packing',
        tasks: [
          { title: 'Make a packing list' },
          { title: 'Charge travel adapters' },
        ],
      },
      {
        title: 'Ready',
        tasks: [
          { title: 'Check documents and tickets' },
          { title: 'Share the itinerary' },
        ],
      },
    ],
  },
]

export function findTemplate(slug: string | undefined) {
  return TEMPLATES.find((template) => template.slug === slug)
}

export function templateCardCount(template: BoardTemplate) {
  return template.columns.reduce(
    (total, column) => total + column.tasks.length,
    0,
  )
}
