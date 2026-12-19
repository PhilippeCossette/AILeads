import { t } from './i18n'

type AuthError = { code?: string; status?: number }

const messages: Record<string, string> = t.auth.errors

// Better Auth returns English messages + stable codes; show French text.
export function authErrorMessage(error: AuthError): string {
  if (error.status === 429) return t.auth.errors.tooManyRequests
  if (error.code && error.code in messages) return messages[error.code]
  return t.auth.errors.generic
}
