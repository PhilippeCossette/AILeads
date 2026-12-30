import { describe, expect, it } from 'vitest'
import {
  hangupTwiml,
  recordingNoticeTwiml,
  rejectTwiml,
  ringTwiml,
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

describe('ringTwiml', () => {
  const call = {
    id: 'call_1',
    callerPhone: '+15145550001',
    cell: '+14385550002',
    record: false,
  }

  it("rings his cell with the caller's number and detects a voicemail", () => {
    const xml = ringTwiml(call)
    expect(xml).toContain('callerId="+15145550001"')
    expect(xml).toContain('>+14385550002</Number>')
    expect(xml).toContain('machineDetection="Enable"')
    expect(xml).toContain(
      'amdStatusCallback="https://api.test/api/twilio/voice/answered-by/call_1"',
    )
    expect(xml).toContain(
      'action="https://api.test/api/twilio/voice/dial-result"',
    )
  })

  it('never records a caller who refused', () => {
    expect(ringTwiml(call)).not.toMatch(/record/i)
  })

  it('records both sides when the caller accepted', () => {
    const xml = ringTwiml({ ...call, record: true })
    expect(xml).toContain('record="record-from-answer-dual"')
    expect(xml).toContain(
      'recordingStatusCallback="https://api.test/api/twilio/voice/call-recording/call_1"',
    )
  })

  it('sends no caller ID for a hidden number', () => {
    expect(ringTwiml({ ...call, callerPhone: null })).not.toContain('callerId')
  })
})

describe('sayAndHangupTwiml', () => {
  it('speaks then hangs up, without recording', () => {
    const xml = sayAndHangupTwiml('Au revoir')
    expect(xml).toContain('Au revoir</Say><Hangup/>')
    expect(xml).not.toContain('<Record')
  })
})

describe('rejectTwiml', () => {
  it('refuses the call as busy', () => {
    expect(rejectTwiml()).toContain('<Reject reason="busy"/>')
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
