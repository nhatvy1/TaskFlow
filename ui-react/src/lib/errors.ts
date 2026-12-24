import axios from 'axios'

interface ErrorPayload {
  message?: string | string[]
  error?: string
}

export function isConflictError(error: unknown) {
  return axios.isAxiosError(error) && error.response?.status === 409
}

export function getErrorMessage(error: unknown, fallback: string) {
  if (axios.isAxiosError<ErrorPayload>(error)) {
    const message = error.response?.data?.message

    if (Array.isArray(message)) {
      return message.join(', ')
    }

    if (typeof message === 'string' && message.trim()) {
      return message
    }
  }

  if (error instanceof Error && error.message) {
    return error.message
  }

  return fallback
}
