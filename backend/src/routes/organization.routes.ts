import { Router } from 'express'
import {
  createOrganizationInputSchema,
  updateOrganizationInputSchema,
} from '../contracts/organization.js'
import {
  completeOnboarding,
  createOrganization,
  getOrganization,
  updateOrganization,
} from '../controllers/organization.controller.js'
import { requireAuth } from '../middleware/require-auth.js'
import { requireOrg, requireOrgRole } from '../middleware/require-org.js'
import { validate } from '../middleware/validate.js'

// Always the logged-in user's own organization: no id in the URL.
export const organizationRouter = Router()

organizationRouter.post(
  '/',
  requireAuth,
  validate({ body: createOrganizationInputSchema }),
  createOrganization,
)
organizationRouter.get('/', requireAuth, requireOrg, getOrganization)
organizationRouter.patch(
  '/',
  requireAuth,
  requireOrg,
  requireOrgRole('owner', 'admin'),
  validate({ body: updateOrganizationInputSchema }),
  updateOrganization,
)
// End of the setup wizard. No body.
organizationRouter.post(
  '/onboarding/complete',
  requireAuth,
  requireOrg,
  requireOrgRole('owner', 'admin'),
  completeOnboarding,
)
