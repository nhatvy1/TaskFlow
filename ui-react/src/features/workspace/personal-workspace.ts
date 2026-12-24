export const PERSONAL_WORKSPACE_SLUG = 'personal'

export const PERSONAL_WORKSPACE = {
  slug: PERSONAL_WORKSPACE_SLUG,
  name: 'Personal workspace',
  description:
    'All of your boards in one place. Share individual boards with teammates by username.',
} as const

export function isPersonalWorkspaceSlug(slug: string | undefined) {
  return slug === PERSONAL_WORKSPACE_SLUG
}
