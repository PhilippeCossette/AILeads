import type { Request, RequestHandler } from 'express'
import { fromNodeHeaders } from 'better-auth/node'
import { auth } from '../lib/auth.js'
import type { AuthSession, AuthUser } from '../lib/auth.js'
import { HttpError } from '../lib/http-error.js'

// Express types expose the global `Express.Request` interface for augmentation.
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthUser
      session?: AuthSession['session']
    }
  }
}

// Loads the Better Auth session from the cookie; 401 if not logged in.
export const requireAuth: RequestHandler = async (req, _res, next) => {
  const result = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  })
  if (!result) throw new HttpError(401, 'Unauthorized')
  req.user = result.user
  req.session = result.session
  next()
}

// Use in controllers behind requireAuth: the logged-in user, never from the client.
export function currentUser(req: Request): AuthUser {
  if (!req.user) throw new HttpError(401, 'Unauthorized')
  return req.user
}
