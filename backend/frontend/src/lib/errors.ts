import axios from 'axios'

const extractMessage = (value: unknown): string | undefined => {
  if (typeof value === 'string') return value
  if (typeof value === 'object' && value !== null && 'message' in value) {
    return typeof value.message === 'string' ? value.message : undefined
  }
  return undefined
}

export const getErrorMessage = (error: unknown, fallback: string) => {
  if (axios.isAxiosError(error)) {
    if (!error.response) {
      if (error.code === 'ECONNABORTED') {
        return 'The request timed out. Please try again.'
      }
      const target = error.config?.baseURL || 'the API server'
      const reason = [error.code, error.message].filter(Boolean).join(': ')
      return `Unable to reach the server (${target}${reason ? ` — ${reason}` : ''}). Check that the backend is running and allows ${window.location.origin}.`
    }
    const data: unknown = error.response.data
    if (typeof data === 'string') {
      const trimmed = data.trim()
      if (trimmed && !trimmed.startsWith('<')) return trimmed
      return fallback
    }
    if (typeof data === 'object' && data !== null) {
      const message = ('message' in data ? extractMessage(data.message) : undefined)
        ?? ('error' in data ? extractMessage(data.error) : undefined)
      return message ?? fallback
    }
    return fallback
  }
  return error instanceof Error ? error.message : fallback
}
