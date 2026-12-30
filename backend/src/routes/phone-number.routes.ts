import { Router } from 'express'
import {
  alertPhoneInputSchema,
  provisionPhoneNumberInputSchema,
  verifyAlertPhoneInputSchema,
  voicemailGreetingInputSchema,
} from '../contracts/phone-number.js'
import * as controller from '../controllers/phone-number.controller.js'
import { requireAuth } from '../middleware/require-auth.js'
import { requireOrg, requireOrgRole } from '../middleware/require-org.js'
import { validate } from '../middleware/validate.js'

// Always the logged-in user's own organization: no id in the URL.
export const phoneNumberRouter = Router()

phoneNumberRouter.use(requireAuth, requireOrg)

phoneNumberRouter.get('/', controller.getPhoneNumber)

const ownerOnly = requireOrgRole('owner')

phoneNumberRouter.post(
  '/',
  ownerOnly,
  validate({ body: provisionPhoneNumberInputSchema }),
  controller.provisionPhoneNumber,
)
phoneNumberRouter.post(
  '/alert-phone',
  ownerOnly,
  validate({ body: alertPhoneInputSchema }),
  controller.requestAlertPhoneCode,
)
phoneNumberRouter.post(
  '/alert-phone/verify',
  ownerOnly,
  validate({ body: verifyAlertPhoneInputSchema }),
  controller.verifyAlertPhone,
)
phoneNumberRouter.put(
  '/voicemail-greeting',
  ownerOnly,
  validate({ body: voicemailGreetingInputSchema }),
  controller.updateVoicemailGreeting,
)
phoneNumberRouter.get('/greeting-recording', controller.getGreetingRecording)
phoneNumberRouter.post(
  '/greeting-recording',
  ownerOnly,
  controller.callToRecordGreeting,
)
phoneNumberRouter.delete(
  '/greeting-recording',
  ownerOnly,
  controller.deleteGreetingRecording,
)
