import express, { Router } from 'express'
import {
  recordingWebhookSchema,
  smsWebhookSchema,
  voiceWebhookSchema,
} from '../contracts/twilio-webhook.js'
import * as twilioController from '../controllers/twilio.controller.js'
import { requireTwilioSignature } from '../middleware/twilio-signature.js'
import { validate } from '../middleware/validate.js'

// Called by Twilio, not the frontend: no session, a signature instead. The
// organization is always found from the number that was called/texted.
export const twilioRouter = Router()

twilioRouter.use(
  express.urlencoded({ extended: false }),
  requireTwilioSignature,
)

twilioRouter.post(
  '/voice',
  validate({ body: voiceWebhookSchema }),
  twilioController.voice,
)
twilioRouter.post('/voicemail-done', twilioController.voicemailDone)
twilioRouter.post(
  '/recording',
  validate({ body: recordingWebhookSchema }),
  twilioController.recording,
)
twilioRouter.post(
  '/sms',
  validate({ body: smsWebhookSchema }),
  twilioController.sms,
)
