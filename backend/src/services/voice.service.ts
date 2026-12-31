// TwiML for each step of a call to the organization's number. Built with the
// Twilio SDK so every text is XML-escaped for us.
import twilio from 'twilio'
import { smsFr } from '../lib/i18n/sms.fr.js'
import { twilioWebhookUrl } from './twilio.service.js'

// Google voice for Canadian French: the one used in the real-call tests of
// 2026-12-29. The ElevenLabs voice tried after it left a silence of a few
// seconds before the greeting. Fallback: 'Polly.Gabrielle-Neural'.
const VOICE = 'Google.fr-CA-Chirp3-HD-Kore'
const SPEECH = { language: 'fr-CA', voice: VOICE } as const
const MAX_VOICEMAIL_SECONDS = 120
const MAX_GREETING_SECONDS = 60
// Seconds of silence that end a voicemail or a dictation: long enough for a
// pause to think, short enough not to record a caller who forgot to hang up.
const VOICEMAIL_SILENCE_SECONDS = 10

// hints: the words the transcription should expect (transcriptionHints).
export function voicemailTwiml(
  org: {
    name: string
    voicemailGreeting: string | null
    greetingAudioId: string | null
  },
  hints: string,
): string {
  const response = new twilio.twiml.VoiceResponse()
  if (org.greetingAudioId) {
    response.play(twilioWebhookUrl(`greeting-audio/${org.greetingAudioId}`))
  } else {
    response.say(
      SPEECH,
      org.voicemailGreeting ??
        smsFr.defaultVoicemailGreeting({ businessName: org.name }),
    )
  }
  recordAndTranscribe(response, hints)
  return response.toString()
}

// The handyman calls his own number to add a lead.
export function dictationTwiml(hints: string): string {
  const response = new twilio.twiml.VoiceResponse()
  response.say(SPEECH, smsFr.ownerDictation)
  recordAndTranscribe(response, hints)
  return response.toString()
}

function recordAndTranscribe(
  response: InstanceType<typeof twilio.twiml.VoiceResponse>,
  hints: string,
): void {
  // Starts after the greeting and runs until the caller hangs up. Settings from
  // Twilio's own fr-CA example: this model has no punctuation or profanity
  // filter. The engine is explicit because 'auto' may use another provider.
  response.start().transcription({
    transcriptionEngine: 'google',
    languageCode: 'fr-CA',
    speechModel: 'long',
    enableAutomaticPunctuation: false,
    profanityFilter: false,
    hints,
    track: 'inbound_track',
    statusCallbackUrl: twilioWebhookUrl('transcription'),
    statusCallbackMethod: 'POST',
  })
  response.record({
    // Without an action, Twilio re-requests the current URL after recording,
    // which would replay the greeting. This one just hangs up.
    action: twilioWebhookUrl('voicemail-done'),
    method: 'POST',
    playBeep: true,
    maxLength: MAX_VOICEMAIL_SECONDS,
    timeout: VOICEMAIL_SILENCE_SECONDS,
    finishOnKey: '#',
    recordingStatusCallback: twilioWebhookUrl('recording'),
    recordingStatusCallbackMethod: 'POST',
  })
  response.hangup()
}

// --- The handyman records his greeting (we called his cell) ---

// He must press 1: otherwise his carrier's voicemail could pick up and be
// recorded as his greeting.
export function greetingIntroTwiml(): string {
  const response = new twilio.twiml.VoiceResponse()
  const gather = response.gather({
    input: ['dtmf'],
    numDigits: 1,
    timeout: 10,
    action: twilioWebhookUrl('greeting/record'),
    method: 'POST',
  })
  gather.say(SPEECH, smsFr.greetingIntro)
  response.hangup()
  return response.toString()
}

export function greetingRecordTwiml(organizationId: string): string {
  const response = new twilio.twiml.VoiceResponse()
  response.say(SPEECH, smsFr.greetingInstructions)
  response.record({
    action: twilioWebhookUrl('greeting/done'),
    method: 'POST',
    playBeep: true,
    maxLength: MAX_GREETING_SECONDS,
    timeout: 5,
    finishOnKey: '#',
    recordingStatusCallback: twilioWebhookUrl(
      `greeting/recording/${encodeURIComponent(organizationId)}`,
    ),
    recordingStatusCallbackMethod: 'POST',
  })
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
