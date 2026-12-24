export const DEFAULT_AUTHENTICATED_PATH = '/workspaces'

export function getSafeNextPath(
  value: string | null | undefined,
  fallback = DEFAULT_AUTHENTICATED_PATH,
) {
  if (!value || !value.startsWith('/') || value.startsWith('//')) {
    return fallback
  }

  return value
}

export function buildLoginPath(next: string) {
  const safeNext = getSafeNextPath(next, '')
  return safeNext
    ? `/login?next=${encodeURIComponent(safeNext)}`
    : '/login'
}
