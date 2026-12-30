import express, { Router } from 'express'
import {
  callStatusWebhookSchema,
  consentWebhookSchema,
  greetingAudioParamsSchema,
  greetingCallWebhookSchema,
  greetingRecordingParamsSchema,
  recordingWebhookSchema,
  smsWebhookSchema,
  transcriptionWebhookSchema,
  voiceWebhookSchema,
} from '../contracts/twilio-webhook.js'
import * as twilioController from '../controllers/twilio.controller.js'
import { requireTwilioSignature } from '../middleware/twilio-signature.js'
import { validate } from '../middleware/validate.js'

// Called by Twilio, not the frontend: no session, a signature instead. The
// organization is always found from the number that was called/texted.
export const twilioRouter = Router()

// Public: Twilio plays it to callers, so anyone who calls can hear it. The id
// can't be guessed and changes with every recording.
twilioRouter.get(
  '/greeting-audio/:audioId',
  validate({ params: greetingAudioParamsSchema }),
  twilioController.greetingAudio,
)

twilioRouter.use(
  express.urlencoded({ extended: false }),
  requireTwilioSignature,
)

twilioRouter.post(
  '/voice',
  validate({ body: voiceWebhookSchema }),
  twilioController.voice,
)
twilioRouter.post(
  '/voice/consent',
  validate({ body: consentWebhookSchema }),
  twilioController.consent,
)
twilioRouter.post(
  '/voice/status',
  validate({ body: callStatusWebhookSchema }),
  twilioController.callStatus,
)
twilioRouter.post('/voicemail-done', twilioController.voicemailDone)
twilioRouter.post(
  '/recording',
  validate({ body: recordingWebhookSchema }),
  twilioController.recording,
)
twilioRouter.post(
  '/transcription',
  validate({ body: transcriptionWebhookSchema }),
  twilioController.transcription,
)
twilioRouter.post('/greeting/start', twilioController.greetingStart)
twilioRouter.post(
  '/greeting/record',
  validate({ body: greetingCallWebhookSchema }),
  twilioController.greetingRecord,
)
twilioRouter.post('/greeting/done', twilioController.greetingDone)
twilioRouter.post(
  '/greeting/recording/:organizationId',
  validate({
    params: greetingRecordingParamsSchema,
    body: recordingWebhookSchema,
  }),
  twilioController.greetingRecording,
)
twilioRouter.post(
  '/sms',
  validate({ body: smsWebhookSchema }),
  twilioController.sms,
)
