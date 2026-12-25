import i18n from '@/i18n'

export const USERNAME_PATTERN = /^[a-zA-Z0-9_.-]+$/
export const USERNAME_MIN_LENGTH = 3
export const USERNAME_MAX_LENGTH = 32
export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 72
export const FULL_NAME_MAX_LENGTH = 80

export function validateUsername(value: string): string | null {
  if (!value) {
    return i18n.t('validation.usernameRequired')
  }

  if (
    value.length < USERNAME_MIN_LENGTH ||
    value.length > USERNAME_MAX_LENGTH
  ) {
    return i18n.t('validation.usernameLength', {
      min: USERNAME_MIN_LENGTH,
      max: USERNAME_MAX_LENGTH,
    })
  }

  if (!USERNAME_PATTERN.test(value)) {
    return i18n.t('validation.usernamePattern')
  }

  return null
}

export function validatePassword(value: string): string | null {
  if (!value) {
    return i18n.t('validation.passwordRequired')
  }

  if (value.length < PASSWORD_MIN_LENGTH) {
    return i18n.t('validation.passwordMin', { min: PASSWORD_MIN_LENGTH })
  }

  if (value.length > PASSWORD_MAX_LENGTH) {
    return i18n.t('validation.passwordMax', { max: PASSWORD_MAX_LENGTH })
  }

  return null
}

export function validateFullName(value: string): string | null {
  if (!value.trim()) {
    return i18n.t('validation.fullNameRequired')
  }

  if (value.length > FULL_NAME_MAX_LENGTH) {
    return i18n.t('validation.fullNameMax', { max: FULL_NAME_MAX_LENGTH })
  }

  return null
}
