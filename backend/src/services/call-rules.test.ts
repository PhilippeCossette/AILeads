import { describe, expect, it } from 'vitest'
import {
  consentFromDigits,
  isCallEnded,
  isLoopedCall,
  isMachine,
  missedStep,
} from './call-rules.js'

describe('consentFromDigits', () => {
  it('only 9 refuses', () => {
    expect(consentFromDigits('9')).toBe('declined')
    expect(consentFromDigits('')).toBe('accepted')
    expect(consentFromDigits('1')).toBe('accepted')
  })
})

describe('isLoopedCall', () => {
  const cell = '+14385550002'
  it('is a loop when his ringing cell forwards back to us', () => {
    expect(
      isLoopedCall({ alreadyRinging: true, forwardedFrom: cell, cell }),
    ).toBe(true)
  })
  it('is a loop when the carrier does not say who forwarded', () => {
    expect(
      isLoopedCall({ alreadyRinging: true, forwardedFrom: undefined, cell }),
    ).toBe(true)
  })
  it('is not a loop when nothing is ringing', () => {
    expect(
      isLoopedCall({ alreadyRinging: false, forwardedFrom: cell, cell }),
    ).toBe(false)
  })
  it('is not a loop when another line forwarded', () => {
    expect(
      isLoopedCall({
        alreadyRinging: true,
        forwardedFrom: '+15145559999',
        cell,
      }),
    ).toBe(false)
  })
})

describe('isMachine', () => {
  it('only a detected machine counts', () => {
    expect(isMachine('machine_start')).toBe(true)
    expect(isMachine('human')).toBe(false)
    expect(isMachine('unknown')).toBe(false)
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
