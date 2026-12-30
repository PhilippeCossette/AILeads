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
  | 'voice/consent'
  | `voice/answered-by/${string}`
  | 'voice/dial-result'
  | `voice/call-recording/${string}`
  | 'voice/status'
  | 'voicemail-done'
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
    voiceUrl: twilioWebhookUrl('voice'),
    voiceMethod: 'POST',
    statusCallback: twilioWebhookUrl('voice/status'),
    statusCallbackMethod: 'POST',
    smsUrl: twilioWebhookUrl('sms'),
    smsMethod: 'POST',
  })
  return { sid: bought.sid, e164: bought.phoneNumber }
}

export async function releaseNumber(sid: string): Promise<void> {
  await twilioClient().incomingPhoneNumbers(sid).remove()
}

export async function hangUpCall(callSid: string): Promise<void> {
  await twilioClient().calls(callSid).update({ status: 'completed' })
}

// Did anyone pick up the leg we dialed from this call?
export async function wasDialedLegAnswered(
  parentCallSid: string,
): Promise<boolean> {
  const legs = await twilioClient().calls.list({ parentCallSid, limit: 5 })
  return legs.some(
    (leg) => leg.status === 'in-progress' || leg.status === 'completed',
  )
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

export async function deleteRecording(sid: string): Promise<void> {
  await twilioClient().recordings(sid).remove()
}

// The recording's MP3, fetched with our credentials so the browser never
// sees Twilio's URL or keys.
// stereo: keeps the caller and the handyman on separate channels.
export async function fetchRecordingAudio(
  sid: string,
  { stereo = false } = {},
): Promise<Response> {
  const credentials = Buffer.from(
    `${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`,
  ).toString('base64')
  const res = await fetch(
    `https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Recordings/${encodeURIComponent(sid)}.mp3${stereo ? '?RequestedChannels=2' : ''}`,
    { headers: { Authorization: `Basic ${credentials}` } },
  )
  if (!res.ok || !res.body) {
    throw new Error(`Twilio recording fetch failed: ${res.status}`)
  }
  return res
}
