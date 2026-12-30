// TwiML for each step of a call to the organization's number. Built with the
// Twilio SDK so every text is XML-escaped for us.
import twilio from 'twilio'
import { smsFr } from '../lib/i18n/sms.fr.js'
import { twilioWebhookUrl } from './twilio.service.js'

// Realistic Canadian French voice. Twilio lists it as a public beta: if it
// fails or sounds wrong, go back to 'Polly.Gabrielle-Neural'.
const VOICE = 'Google.fr-CA-Chirp3-HD-Kore'
const SPEECH = { language: 'fr-CA', voice: VOICE } as const
const CONSENT_WAIT_SECONDS = 2
// Short enough to stop before most carriers' voicemail picks up.
const RING_SECONDS = 20
const MAX_VOICEMAIL_SECONDS = 120

// Recording notice. Twilio calls voice/consent with the key, or without one
// when nothing was pressed.
export function recordingNoticeTwiml(): string {
  const response = new twilio.twiml.VoiceResponse()
  const gather = response.gather({
    input: ['dtmf'],
    numDigits: 1,
    timeout: CONSENT_WAIT_SECONDS,
    actionOnEmptyResult: true,
    action: twilioWebhookUrl('voice/consent'),
    method: 'POST',
  })
  gather.say(SPEECH, smsFr.recordingNotice)
  return response.toString()
}

// Rings the handyman's cell and, only if the caller accepted, records the
// conversation. Shows the caller's number. No callerId for a
// hidden number: Twilio then passes on what it received.
export function ringTwiml(call: {
  id: string
  callerPhone: string | null
  cell: string
  record: boolean
}): string {
  const response = new twilio.twiml.VoiceResponse()
  const dial = response.dial({
    timeout: RING_SECONDS,
    answerOnBridge: true,
    ...(call.callerPhone ? { callerId: call.callerPhone } : {}),
    ...(call.record
      ? {
          record: 'record-from-answer-dual' as const,
          recordingStatusCallback: twilioWebhookUrl(
            `voice/call-recording/${call.id}`,
          ),
          recordingStatusCallbackMethod: 'POST',
        }
      : {}),
    action: twilioWebhookUrl('voice/dial-result'),
    method: 'POST',
  })
  dial.number(
    {
      // Tells us when his carrier's voicemail picked up instead of him.
      machineDetection: 'Enable',
      amdStatusCallback: twilioWebhookUrl(`voice/answered-by/${call.id}`),
      amdStatusCallbackMethod: 'POST',
    },
    call.cell,
  )
  return response.toString()
}

export function voicemailTwiml(org: {
  name: string
  voicemailGreeting: string | null
}): string {
  const response = new twilio.twiml.VoiceResponse()
  response.say(
    SPEECH,
    org.voicemailGreeting ??
      smsFr.defaultVoicemailGreeting({ businessName: org.name }),
  )
  response.record({
    // Without an action, Twilio re-requests the current URL after recording,
    // which would replay the greeting. This one just hangs up.
    action: twilioWebhookUrl('voicemail-done'),
    method: 'POST',
    playBeep: true,
    maxLength: MAX_VOICEMAIL_SECONDS,
    timeout: 5,
    finishOnKey: '#',
    recordingStatusCallback: twilioWebhookUrl('recording'),
    recordingStatusCallbackMethod: 'POST',
  })
  response.hangup()
  return response.toString()
}

export function sayAndHangupTwiml(text: string): string {
  const response = new twilio.twiml.VoiceResponse()
  response.say(SPEECH, text)
  response.hangup()
  return response.toString()
}

export function hangupTwiml(): string {
  const response = new twilio.twiml.VoiceResponse()
  response.hangup()
  return response.toString()
}

// Refuses the call without answering it.
export function rejectTwiml(): string {
  const response = new twilio.twiml.VoiceResponse()
  response.reject({ reason: 'busy' })
  return response.toString()
}
