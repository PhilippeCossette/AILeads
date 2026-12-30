// Thin wrapper over the Twilio SDK. Everything Twilio goes through here, so
// tests mock this one module. No database access here.
import twilio from 'twilio'
import type { QuebecAreaCode } from '../contracts/phone-number.js'
import { env } from '../lib/env.js'
import { HttpError } from '../lib/http-error.js'

let client: twilio.Twilio | null = null
function twilioClient(): twilio.Twilio {
  client ??= twilio(env.TWILIO_ACCOUNT_SID, env.TWILIO_AUTH_TOKEN)
  return client
}

export type TwilioWebhook =
  | 'voice'
  | 'voice/status'
  | 'voicemail-done'
  | 'transcription'
  | 'greeting/start'
  | 'greeting/record'
  | 'greeting/done'
  | `greeting/recording/${string}`
  | `greeting-audio/${string}`
  | 'sms'
  | 'recording'

// The exact URL Twilio calls. Signatures are computed on it, so it must match
// what Twilio sees (the public tunnel/host), not localhost.
export function twilioWebhookUrl(webhook: TwilioWebhook): string {
  return `${env.PUBLIC_API_URL}/api/twilio/${webhook}`
}

export function isValidTwilioSignature(
  signature: string,
  url: string,
  params: Record<string, string>,
): boolean {
  return twilio.validateRequest(env.TWILIO_AUTH_TOKEN, signature, url, params)
}

// Buys a local Canadian number that can do SMS + voice, and points its
// webhooks at this API.
// Where Twilio sends a number's calls, call status and texts. Set when the
// number is bought, and again by syncNumberWebhooks when the URL changes.
function numberWebhooks() {
  return {
    voiceUrl: twilioWebhookUrl('voice'),
    voiceMethod: 'POST',
    statusCallback: twilioWebhookUrl('voice/status'),
    statusCallbackMethod: 'POST',
    smsUrl: twilioWebhookUrl('sms'),
    smsMethod: 'POST',
  } as const
}

export async function buyLocalNumber(
  areaCode: QuebecAreaCode,
): Promise<{ sid: string; e164: string }> {
  const [available] = await twilioClient()
    .availablePhoneNumbers('CA')
    .local.list({
      areaCode: Number(areaCode),
      smsEnabled: true,
      voiceEnabled: true,
      limit: 1,
    })
  if (!available) {
    throw new HttpError(409, 'No number available for this area code')
  }
  const bought = await twilioClient().incomingPhoneNumbers.create({
    phoneNumber: available.phoneNumber,
    ...numberWebhooks(),
  })
  return { sid: bought.sid, e164: bought.phoneNumber }
}

export async function updateNumberWebhooks(sid: string): Promise<void> {
  await twilioClient().incomingPhoneNumbers(sid).update(numberWebhooks())
}

export async function releaseNumber(sid: string): Promise<void> {
  await twilioClient().incomingPhoneNumbers(sid).remove()
}

// Returns the Twilio message SID. Callers must check opt-outs first
// (sms.service.ts does).
export async function sendSms(
  from: string,
  to: string,
  body: string,
): Promise<string> {
  const message = await twilioClient().messages.create({ from, to, body })
  return message.sid
}

// Calls someone. Twilio asks the webhook what to say once they pick up.
export async function startCall(
  from: string,
  to: string,
  webhook: TwilioWebhook,
): Promise<void> {
  await twilioClient().calls.create({
    from,
    to,
    url: twilioWebhookUrl(webhook),
    method: 'POST',
    timeout: 25,
  })
}

export async function deleteRecording(sid: string): Promise<void> {
  await twilioClient().recordings(sid).remove()
}

// The recording's MP3, fetched with our credentials so the browser never
// sees Twilio's URL or keys.
export async function fetchRecordingAudio(sid: string): Promise<Response> {
  const credentials = Buffer.from(
    `${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`,
  ).toString('base64')
  const res = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Recordings/${encodeURIComponent(sid)}.mp3`,
    { headers: { Authorization: `Basic ${credentials}` } },
  )
  if (!res.ok || !res.body) {
    throw new Error(`Twilio recording fetch failed: ${res.status}`)
  }
  return res
}
