import type { ErrorRequestHandler, RequestHandler } from 'express'
import type { ErrorResponse } from '../contracts/error.js'
import { HttpError, isExposedClientError } from '../lib/http-error.js'

export const notFoundHandler: RequestHandler = () => {
  throw new HttpError(404, 'Not found')
}

// Central error handler: always JSON `{ error }`, never stack traces.
export const errorHandler: ErrorRequestHandler<
  Record<string, string>,
  ErrorResponse
> = (err: unknown, _req, res, _next) => {
  if (err instanceof HttpError || isExposedClientError(err)) {
    res.status(err.status).json({ error: err.message })
    return
  }
  console.error(err)
  res.status(500).json({ error: 'Internal server error' })
}
