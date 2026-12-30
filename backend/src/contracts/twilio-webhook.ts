// Form fields we read from Twilio webhooks. Backend only (the frontend never
// calls these). Twilio sends many more fields, so unknown keys are stripped.
import { z } from 'zod'

export const voiceWebhookSchema = z.object({
  CallSid: z.string().min(1),
  From: z.string(),
  To: z.string().min(1),
})

// The caller's answer to the recording notice. No Digits = no key pressed.
export const consentWebhookSchema = z.object({
  CallSid: z.string().min(1),
  Digits: z.string().default(''),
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

// Live transcription of the voicemail: one request per event. TranscriptionData
// is JSON text, only sent with 'transcription-content'.
export const transcriptionWebhookSchema = z.object({
  CallSid: z.string().min(1),
  TranscriptionEvent: z.string(),
  TranscriptionData: z.string().default(''),
})

// We call the handyman to record his greeting: From is our number.
export const greetingCallWebhookSchema = z.object({
  From: z.string().min(1),
  Digits: z.string().default(''),
})
export const greetingRecordingParamsSchema = z.object({
  organizationId: z.string().min(1),
})
export const greetingAudioParamsSchema = z.object({ audioId: z.uuid() })

export type TranscriptionWebhook = z.infer<typeof transcriptionWebhookSchema>
export type GreetingCallWebhook = z.infer<typeof greetingCallWebhookSchema>
export type GreetingRecordingParams = z.infer<
  typeof greetingRecordingParamsSchema
>
export type GreetingAudioParams = z.infer<typeof greetingAudioParamsSchema>
export type VoiceWebhook = z.infer<typeof voiceWebhookSchema>
export type ConsentWebhook = z.infer<typeof consentWebhookSchema>
export type CallStatusWebhook = z.infer<typeof callStatusWebhookSchema>
export type SmsWebhook = z.infer<typeof smsWebhookSchema>
export type RecordingWebhook = z.infer<typeof recordingWebhookSchema>
