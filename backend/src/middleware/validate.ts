import type { RequestHandler } from 'express'
import { z } from 'zod'
import { HttpError } from '../lib/http-error.js'

type Schemas = {
  body?: z.ZodType
  params?: z.ZodType
  query?: z.ZodType
}

// Validates req.body / req.params / req.query with contract schemas and
// replaces them with the parsed (typed, stripped) values. 400 on failure.
export function validate(schemas: Schemas): RequestHandler {
  return (req, _res, next) => {
    for (const key of ['body', 'params', 'query'] as const) {
      const schema = schemas[key]
      if (!schema) continue
      const result = schema.safeParse(req[key])
      if (!result.success) {
        throw new HttpError(400, z.prettifyError(result.error))
      }
      // Express 5 makes req.query a getter, so redefine instead of assigning.
      Object.defineProperty(req, key, {
        value: result.data,
        writable: true,
        configurable: true,
        enumerable: true,
      })
    }
    next()
  }
}
