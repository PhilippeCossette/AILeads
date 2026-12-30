import { Router } from 'express'
import {
  createLeadInputSchema,
  leadDraftInputSchema,
  leadIdParamsSchema,
  leadListQuerySchema,
  updateLeadInputSchema,
} from '../contracts/lead.js'
import * as controller from '../controllers/lead.controller.js'
import { requireAuth } from '../middleware/require-auth.js'
import { requireOrg, requireOrgRole } from '../middleware/require-org.js'
import { validate } from '../middleware/validate.js'

// Leads are always looked up within the logged-in user's organization.
export const leadRouter = Router()

leadRouter.use(requireAuth, requireOrg)

leadRouter.get(
  '/',
  validate({ query: leadListQuerySchema }),
  controller.listLeads,
)
leadRouter.post(
  '/',
  validate({ body: createLeadInputSchema }),
  controller.createLead,
)
leadRouter.post(
  '/draft',
  validate({ body: leadDraftInputSchema }),
  controller.draftLead,
)
// Before /:leadId, which would reject "summary" as a non-uuid.
leadRouter.get('/summary', controller.getSummary)

leadRouter.get(
  '/:leadId',
  validate({ params: leadIdParamsSchema }),
  controller.getLead,
)
leadRouter.patch(
  '/:leadId',
  validate({ params: leadIdParamsSchema, body: updateLeadInputSchema }),
  controller.updateLead,
)
leadRouter.delete(
  '/:leadId',
  requireOrgRole('owner'),
  validate({ params: leadIdParamsSchema }),
  controller.deleteLead,
)
leadRouter.get(
  '/:leadId/voicemail',
  validate({ params: leadIdParamsSchema }),
  controller.getVoicemail,
)
