import type { Request, Response } from 'express'
import twilio from 'twilio'
import type {
  AnsweredByParams,
  AnsweredByWebhook,
  CallRecordingParams,
  CallStatusWebhook,
  ConsentWebhook,
  DialResultWebhook,
  RecordingWebhook,
  SmsWebhook,
  VoiceWebhook,
} from '../contracts/twilio-webhook.js'
import * as answeredCallService from '../services/answered-call.service.js'
import * as callFlowService from '../services/call-flow.service.js'
import * as intakeService from '../services/intake.service.js'
import { hangupTwiml } from '../services/voice.service.js'

type Params = Record<string, string>

export async function voice(
  req: Request<Params, string, VoiceWebhook>,
  res: Response<string>,
) {
  res.type('text/xml').send(await callFlowService.handleIncomingCall(req.body))
}

export async function consent(
  req: Request<Params, string, ConsentWebhook>,
  res: Response<string>,
) {
  res.type('text/xml').send(await callFlowService.handleConsent(req.body))
}

export async function answeredBy(
  req: Request<AnsweredByParams, unknown, AnsweredByWebhook>,
  res: Response,
) {
  await callFlowService.handleAnsweredBy(req.params.callId, req.body)
  res.sendStatus(204)
}

export async function dialResult(
  req: Request<Params, string, DialResultWebhook>,
  res: Response<string>,
) {
  res.type('text/xml').send(await callFlowService.handleDialResult(req.body))
}

export async function callRecording(
  req: Request<CallRecordingParams, unknown, RecordingWebhook>,
  res: Response,
) {
  await answeredCallService.handleCallRecording(req.params.callId, req.body)
  res.sendStatus(204)
}

export async function callStatus(
  req: Request<Params, unknown, CallStatusWebhook>,
  res: Response,
) {
  await callFlowService.handleCallStatus(req.body)
  res.sendStatus(204)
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
