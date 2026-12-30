import { describe, expect, it } from 'vitest'
import { consentFromDigits, isCallEnded, missedStep } from './call-rules.js'

describe('consentFromDigits', () => {
  it('only 9 refuses', () => {
    expect(consentFromDigits('9')).toBe('declined')
    expect(consentFromDigits('')).toBe('accepted')
    expect(consentFromDigits('1')).toBe('accepted')
  })
})

describe('isCallEnded', () => {
  it('knows the final statuses', () => {
    expect(isCallEnded('completed')).toBe(true)
    expect(isCallEnded('no-answer')).toBe(true)
    expect(isCallEnded('in-progress')).toBe(false)
  })
})

describe('missedStep', () => {
  const callerPhone = '+15145550001'
  it('offers a voicemail only when the recording was accepted', () => {
    expect(missedStep({ callerPhone, recordingConsent: 'accepted' })).toBe(
      'voicemail',
    )
    expect(missedStep({ callerPhone, recordingConsent: 'declined' })).toBe(
      'no-voicemail',
    )
    expect(missedStep({ callerPhone, recordingConsent: null })).toBe(
      'no-voicemail',
    )
  })
  it('a hidden number gets neither voicemail nor text', () => {
    expect(
      missedStep({ callerPhone: null, recordingConsent: 'accepted' }),
    ).toBe('hidden-number')
  })
})
