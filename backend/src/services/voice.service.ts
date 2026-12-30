// TwiML for each step of a call to the organization's number. Built with the
// Twilio SDK so every text is XML-escaped for us.
import twilio from 'twilio'
import { smsFr } from '../lib/i18n/sms.fr.js'
import { twilioWebhookUrl } from './twilio.service.js'

// ElevenLabs voice that Twilio lists for Canadian French. ElevenLabs in <Say>
// is a public beta: if it fails or sounds wrong, go back to
// 'Google.fr-CA-Chirp3-HD-Kore' (beta) or 'Polly.Gabrielle-Neural'.
const VOICE = 'ElevenLabs.IPgYtHTNLjC7Bq7IPHrm'
const SPEECH = { language: 'fr-CA', voice: VOICE } as const
const CONSENT_WAIT_SECONDS = 2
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
