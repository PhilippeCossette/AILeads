import { Router } from 'express'
import { leadIdParamsSchema } from '../contracts/lead.js'
import * as controller from '../controllers/lead.controller.js'
import { requireAuth } from '../middleware/require-auth.js'
import { requireOrg } from '../middleware/require-org.js'
import { validate } from '../middleware/validate.js'

// Leads are always looked up within the logged-in user's organization.
export const leadRouter = Router()

leadRouter.use(requireAuth, requireOrg)

leadRouter.get(
  '/:leadId',
  validate({ params: leadIdParamsSchema }),
  controller.getLead,
)
leadRouter.get(
  '/:leadId/voicemail',
  validate({ params: leadIdParamsSchema }),
  controller.getVoicemail,
)
