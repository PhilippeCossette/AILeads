import { Router } from 'express'
import { assistantPreviewInputSchema } from '../contracts/assistant.js'
import * as controller from '../controllers/assistant.controller.js'
import { requireAuth } from '../middleware/require-auth.js'
import { requireOrg, requireOrgRole } from '../middleware/require-org.js'
import { validate } from '../middleware/validate.js'

// The owner tries his assistant. Always his own business; nothing is sent.
export const assistantRouter = Router()

assistantRouter.use(requireAuth, requireOrg, requireOrgRole('owner', 'admin'))

assistantRouter.get('/preview', controller.getFirstMessage)
assistantRouter.post(
  '/preview',
  validate({ body: assistantPreviewInputSchema }),
  controller.preview,
)
