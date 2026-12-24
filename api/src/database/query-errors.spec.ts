import { isUniqueConstraintViolation } from './query-errors'

describe('isUniqueConstraintViolation', () => {
  it('detects PostgreSQL unique violation from driverError.code', () => {
    expect(
      isUniqueConstraintViolation({
        driverError: { code: '23505' },
        code: 'QUERY_FAILED',
      }),
    ).toBe(true)
  })

  it('detects PostgreSQL unique violation from top-level code', () => {
    expect(isUniqueConstraintViolation({ code: '23505' })).toBe(true)
  })

  it('ignores other errors', () => {
    expect(isUniqueConstraintViolation({ code: '23503' })).toBe(false)
    expect(isUniqueConstraintViolation(new Error('boom'))).toBe(false)
    expect(isUniqueConstraintViolation(null)).toBe(false)
  })
})
