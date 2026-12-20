import type { RequestHandler } from 'express'
import { env } from '../lib/env.js'
import { HttpError } from '../lib/http-error.js'
import { isValidTwilioSignature } from '../services/twilio.service.js'

// Rejects any webhook not signed by Twilio with our auth token. Use after
// express.urlencoded() and BEFORE validate() (the signature covers every
// field, including the ones validate() strips).
export const requireTwilioSignature: RequestHandler = (req, _res, next) => {
  const signature = req.get('x-twilio-signature')
  const url = `${env.PUBLIC_API_URL}${req.originalUrl}`
  const params: Record<string, string> =
    typeof req.body === 'object' && req.body !== null ? req.body : {}
  if (!signature || !isValidTwilioSignature(signature, url, params)) {
    throw new HttpError(403, 'Invalid Twilio signature')
  }
  next()
}
