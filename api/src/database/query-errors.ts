export function isUniqueConstraintViolation(error: unknown): boolean {
  const candidate = error as
    | {
        code?: string
        driverError?: { code?: string }
      }
    | null
    | undefined

  if (candidate === null || typeof candidate !== 'object') {
    return false
  }

  const code = candidate.driverError?.code ?? candidate.code

  return code === '23505'
}
