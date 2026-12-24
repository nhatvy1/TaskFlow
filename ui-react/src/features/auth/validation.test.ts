import { describe, expect, it } from 'vitest'
import {
  validateFullName,
  validatePassword,
  validateUsername,
} from './validation'

describe('auth validation', () => {
  it('accepts a valid username', () => {
    expect(validateUsername('alice_01')).toBeNull()
  })

  it('rejects invalid usernames', () => {
    expect(validateUsername('al')).toMatch(/3–32/)
    expect(validateUsername('alice smith')).toMatch(/letters, numbers/)
  })

  it('checks password length', () => {
    expect(validatePassword('password123')).toBeNull()
    expect(validatePassword('short')).toMatch(/at least 8/)
    expect(validatePassword('x'.repeat(73))).toMatch(/at most 72/)
  })

  it('requires a full name', () => {
    expect(validateFullName('Alice Nguyen')).toBeNull()
    expect(validateFullName('  ')).not.toBeNull()
  })
})
