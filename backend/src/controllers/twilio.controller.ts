import type { Request, Response } from 'express'
import twilio from 'twilio'
import type {
  RecordingWebhook,
  SmsWebhook,
  VoiceWebhook,
} from '../contracts/twilio-webhook.js'
import * as intakeService from '../services/intake.service.js'
import { hangupTwiml } from '../services/voice.service.js'

type Params = Record<string, string>

export async function voice(
  req: Request<Params, string, VoiceWebhook>,
  res: Response<string>,
) {
  res.type('text/xml').send(await intakeService.handleMissedCall(req.body))
}

export function voicemailDone(_req: Request, res: Response<string>) {
  res.type('text/xml').send(hangupTwiml())
}

export async function recording(
  req: Request<Params, unknown, RecordingWebhook>,
  res: Response,
) {
  await intakeService.handleRecording(req.body)
  res.sendStatus(204)
}

// Replies go out through the REST API (in the background), so the TwiML
// answer is always empty.
export async function sms(
  req: Request<Params, string, SmsWebhook>,
  res: Response<string>,
) {
  await intakeService.handleInboundSms(req.body)
  res.type('text/xml').send(new twilio.twiml.MessagingResponse().toString())
}
