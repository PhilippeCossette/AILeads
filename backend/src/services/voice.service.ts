// TwiML for a forwarded call: read the greeting, then record a voicemail.
// Built with the Twilio SDK so the greeting is XML-escaped for us.
import twilio from 'twilio'
import { smsFr } from '../lib/i18n/sms.fr.js'
import { twilioWebhookUrl } from './twilio.service.js'

// Quebec French neural voice.
const VOICE = 'Polly.Gabrielle-Neural'
const MAX_VOICEMAIL_SECONDS = 120

export function voicemailTwiml(org: {
  name: string
  voicemailGreeting: string | null
}): string {
  const response = new twilio.twiml.VoiceResponse()
  response.say(
    { language: 'fr-CA', voice: VOICE },
    org.voicemailGreeting ??
      smsFr.defaultVoicemailGreeting({ businessName: org.name }),
  )
  response.record({
    // Without an action, Twilio re-requests the voice URL after recording,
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

export function hangupTwiml(): string {
  const response = new twilio.twiml.VoiceResponse()
  response.hangup()
  return response.toString()
}
