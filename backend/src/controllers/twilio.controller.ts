import type { Request, Response } from 'express'
import twilio from 'twilio'
import type {
  CallStatusWebhook,
  ConsentWebhook,
  GreetingAudioParams,
  GreetingCallWebhook,
  GreetingRecordingParams,
  RecordingWebhook,
  SmsWebhook,
  TranscriptionWebhook,
  VoiceWebhook,
} from '../contracts/twilio-webhook.js'
import { smsFr } from '../lib/i18n/sms.fr.js'
import * as callFlowService from '../services/call-flow.service.js'
import * as greetingService from '../services/greeting.service.js'
import * as intakeService from '../services/intake.service.js'
import {
  greetingIntroTwiml,
  hangupTwiml,
  sayAndHangupTwiml,
} from '../services/voice.service.js'
import * as voicemailService from '../services/voicemail.service.js'
import { streamRecording } from './stream-recording.js'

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

export async function transcription(
  req: Request<Params, unknown, TranscriptionWebhook>,
  res: Response,
) {
  await voicemailService.handleTranscription(req.body)
  res.sendStatus(204)
}

export function greetingStart(_req: Request, res: Response<string>) {
  res.type('text/xml').send(greetingIntroTwiml())
}

export async function greetingRecord(
  req: Request<Params, string, GreetingCallWebhook>,
  res: Response<string>,
) {
  res.type('text/xml').send(await greetingService.handleGreetingKey(req.body))
}

export function greetingDone(_req: Request, res: Response<string>) {
  res.type('text/xml').send(sayAndHangupTwiml(smsFr.greetingSaved))
}

export async function greetingRecording(
  req: Request<GreetingRecordingParams, unknown, RecordingWebhook>,
  res: Response,
) {
  await greetingService.saveGreetingRecording(
    req.params.organizationId,
    req.body,
  )
  res.sendStatus(204)
}

export async function greetingAudio(
  req: Request<GreetingAudioParams>,
  res: Response,
) {
  const sid = await greetingService.getGreetingSidByAudioId(req.params.audioId)
  await streamRecording(sid, res)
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
