import { describe, expect, it } from 'vitest'
import {
  hangupTwiml,
  recordingNoticeTwiml,
  sayAndHangupTwiml,
  voicemailTwiml,
} from './voice.service.js'

describe('recordingNoticeTwiml', () => {
  const xml = recordingNoticeTwiml()

  it('announces the recording and how to refuse it', () => {
    expect(xml).toContain('peut être enregistré')
    expect(xml).toContain('appuyez sur le 9')
  })

  it('continues even when no key is pressed', () => {
    expect(xml).toContain('actionOnEmptyResult="true"')
    expect(xml).toContain('numDigits="1"')
    expect(xml).toContain('action="https://api.test/api/twilio/voice/consent"')
  })
})

describe('sayAndHangupTwiml', () => {
  it('speaks then hangs up, without recording', () => {
    const xml = sayAndHangupTwiml('Au revoir')
    expect(xml).toContain('Au revoir</Say><Hangup/>')
    expect(xml).not.toContain('<Record')
  })
})

describe('voicemailTwiml', () => {
  it('reads the default greeting in Quebec French, then records', () => {
    const xml = voicemailTwiml({
      name: 'Rénovations Tremblay',
      voicemailGreeting: null,
    })
    expect(xml).toContain('language="fr-CA"')
    expect(xml).toContain("Rénovations Tremblay n'a pas pu répondre")
    expect(xml).toContain('<Record')
    expect(xml).toContain(
      'recordingStatusCallback="https://api.test/api/twilio/recording"',
    )
    expect(xml).toContain('action="https://api.test/api/twilio/voicemail-done"')
  })

  it('uses the custom greeting and escapes it', () => {
    const xml = voicemailTwiml({
      name: 'X',
      voicemailGreeting: 'Plomberie <Tremblay> & fils',
    })
    expect(xml).toContain('Plomberie &lt;Tremblay&gt; &amp; fils')
    expect(xml).not.toContain('<Tremblay>')
  })
})

describe('hangupTwiml', () => {
  it('hangs up', () => {
    expect(hangupTwiml()).toContain('<Hangup/>')
  })
})
