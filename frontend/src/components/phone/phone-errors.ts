import { ApiError } from '#/lib/api'
import { t } from '#/lib/i18n'

// Backend errors are English for developers; the user sees French by status.
export function phoneErrorMessage(
  error: unknown,
  byStatus: Partial<Record<number, string>>,
): string {
  if (error instanceof ApiError) {
    return byStatus[error.status] ?? t.auth.errors.generic
  }
  return t.common.serverError
}
