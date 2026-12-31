import { Router } from 'express'
import {
  businessSuggestInputSchema,
  putBusinessFaqsInputSchema,
  putBusinessServicesInputSchema,
} from '../contracts/business.js'
import * as controller from '../controllers/business.controller.js'
import { requireAuth } from '../middleware/require-auth.js'
import { requireOrg, requireOrgRole } from '../middleware/require-org.js'
import { validate } from '../middleware/validate.js'

// Always the logged-in user's own business: no id in the URL.
export const businessRouter = Router()

businessRouter.use(requireAuth, requireOrg)

businessRouter.get('/services', controller.listServices)
businessRouter.put(
  '/services',
  requireOrgRole('owner', 'admin'),
  validate({ body: putBusinessServicesInputSchema }),
  controller.putServices,
)
businessRouter.get('/faqs', controller.listFaqs)
businessRouter.put(
  '/faqs',
  requireOrgRole('owner', 'admin'),
  validate({ body: putBusinessFaqsInputSchema }),
  controller.putFaqs,
)
// Reads his website and suggests a profile; nothing is saved.
businessRouter.post(
  '/suggest',
  requireOrgRole('owner', 'admin'),
  validate({ body: businessSuggestInputSchema }),
  controller.suggest,
)
