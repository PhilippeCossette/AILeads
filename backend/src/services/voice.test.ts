import { describe, expect, it } from 'vitest'
import { hangupTwiml, voicemailTwiml } from './voice.service.js'

describe('voicemailTwiml', () => {
  it('reads the default greeting in Quebec French, then records', () => {
    const xml = voicemailTwiml({
      name: 'Rénovations Tremblay',
      voicemailGreeting: null,
    })
    expect(xml).toContain('language="fr-CA"')
    expect(xml).toContain('vous avez joint Rénovations Tremblay')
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
