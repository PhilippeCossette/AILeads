import type { Request, RequestHandler } from 'express'
import type { MembershipRole } from '../contracts/organization.js'
import { HttpError } from '../lib/http-error.js'
import { getMembershipForUser } from '../services/organization.service.js'
import type { OrgContext } from '../services/organization.service.js'
import { currentUser } from './require-auth.js'

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      org?: OrgContext
    }
  }
}

// Use after requireAuth: loads the logged-in user's organization (never from
// the URL/body). 404 if the user hasn't completed onboarding.
export const requireOrg: RequestHandler = async (req, _res, next) => {
  const org = await getMembershipForUser(currentUser(req).id)
  if (!org) throw new HttpError(404, 'No organization')
  req.org = org
  next()
}

// Use after requireOrg: 403 unless the user's role is one of `roles`.
export function requireOrgRole(...roles: MembershipRole[]): RequestHandler {
  return (req, _res, next) => {
    if (!roles.includes(currentOrg(req).role)) {
      throw new HttpError(403, 'Forbidden')
    }
    next()
  }
}

// Use in controllers behind requireOrg.
export function currentOrg(req: Request): OrgContext {
  if (!req.org) throw new HttpError(404, 'No organization')
  return req.org
}
