export const USERNAME_PATTERN = /^[a-zA-Z0-9_.-]+$/
export const USERNAME_MIN_LENGTH = 3
export const USERNAME_MAX_LENGTH = 32
export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 72
export const FULL_NAME_MAX_LENGTH = 80

export function validateUsername(value: string): string | null {
  if (!value) {
    return 'Enter a username.'
  }

  if (
    value.length < USERNAME_MIN_LENGTH ||
    value.length > USERNAME_MAX_LENGTH
  ) {
    return `Username must be ${USERNAME_MIN_LENGTH}–${USERNAME_MAX_LENGTH} characters.`
  }

  if (!USERNAME_PATTERN.test(value)) {
    return 'Use only letters, numbers, dots, underscores and hyphens.'
  }

  return null
}

export function validatePassword(value: string): string | null {
  if (!value) {
    return 'Enter a password.'
  }

  if (value.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`
  }

  if (value.length > PASSWORD_MAX_LENGTH) {
    return `Password must be at most ${PASSWORD_MAX_LENGTH} characters.`
  }

  return null
}

export function validateFullName(value: string): string | null {
  if (!value.trim()) {
    return 'Enter your full name.'
  }

  if (value.length > FULL_NAME_MAX_LENGTH) {
    return `Full name must be at most ${FULL_NAME_MAX_LENGTH} characters.`
  }

  return null
}
