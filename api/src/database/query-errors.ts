export function isUniqueConstraintViolation(error: unknown): boolean {
  const candidate = error as {
    code?: string
    driverError?: { code?: string }
  }
  const code = candidate.driverError?.code ?? candidate.code

  return typeof code === 'string' && code.startsWith('SQLITE_CONSTRAINT')
}
