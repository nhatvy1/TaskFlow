import i18n from '@/i18n'

export const PERSONAL_WORKSPACE_SLUG = 'personal'

export const PERSONAL_WORKSPACE = {
  slug: PERSONAL_WORKSPACE_SLUG,
  get name() {
    return i18n.t('labels.personalWorkspace')
  },
  get description() {
    return i18n.t('labels.personalWorkspaceDescription')
  },
}

export function isPersonalWorkspaceSlug(slug: string | undefined) {
  return slug === PERSONAL_WORKSPACE_SLUG
}
