// Throw this from controllers/services/middleware to send a specific status code.
export class HttpError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
    this.name = 'HttpError'
  }
}

// Errors from body-parser (bad JSON, too large...) carry a safe-to-show 4xx status.
export function isExposedClientError(
  err: unknown,
): err is { status: number; message: string; expose: true } {
  return (
    typeof err === 'object' &&
    err !== null &&
    'status' in err &&
    typeof err.status === 'number' &&
    err.status >= 400 &&
    err.status < 500 &&
    'expose' in err &&
    err.expose === true
  )
}
