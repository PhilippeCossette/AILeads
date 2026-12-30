// Form fields we read from Twilio webhooks. Backend only (the frontend never
// calls these). Twilio sends many more fields, so unknown keys are stripped.
import { z } from 'zod'

export const voiceWebhookSchema = z.object({
  CallSid: z.string().min(1),
  From: z.string(),
  To: z.string().min(1),
  ForwardedFrom: z.string().optional(), // set by some carriers only
})

// The caller's answer to the recording notice. No Digits = no key pressed.
export const consentWebhookSchema = z.object({
  CallSid: z.string().min(1),
  Digits: z.string().default(''),
})

// CallSid is the leg to the handyman's cell, not the caller's call.
export const answeredByParamsSchema = z.object({ callId: z.uuid() })
export const answeredByWebhookSchema = z.object({
  CallSid: z.string().min(1),
  AnsweredBy: z.string().default('unknown'),
})

export const callRecordingParamsSchema = z.object({ callId: z.uuid() })

export const dialResultWebhookSchema = z.object({
  CallSid: z.string().min(1),
  DialCallStatus: z.string(),
})

export const callStatusWebhookSchema = z.object({
  CallSid: z.string().min(1),
  CallStatus: z.string(),
})

export const smsWebhookSchema = z.object({
  MessageSid: z.string().min(1),
  From: z.string().min(1),
  To: z.string().min(1),
  Body: z.string().default(''),
})

export const recordingWebhookSchema = z.object({
  CallSid: z.string().min(1),
  RecordingSid: z.string().min(1),
  RecordingStatus: z.string(),
  RecordingDuration: z.coerce.number().int().nonnegative().default(0),
})

export type VoiceWebhook = z.infer<typeof voiceWebhookSchema>
export type ConsentWebhook = z.infer<typeof consentWebhookSchema>
export type AnsweredByParams = z.infer<typeof answeredByParamsSchema>
export type CallRecordingParams = z.infer<typeof callRecordingParamsSchema>
export type AnsweredByWebhook = z.infer<typeof answeredByWebhookSchema>
export type DialResultWebhook = z.infer<typeof dialResultWebhookSchema>
export type CallStatusWebhook = z.infer<typeof callStatusWebhookSchema>
export type SmsWebhook = z.infer<typeof smsWebhookSchema>
export type RecordingWebhook = z.infer<typeof recordingWebhookSchema>
