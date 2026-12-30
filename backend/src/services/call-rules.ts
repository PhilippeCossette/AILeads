// Pure rules for a call. No I/O here, so they are unit-tested directly.
const DECLINE_KEY = '9'

export type RecordingConsent = 'accepted' | 'declined'

// Any other key, or no key at all, accepts (the notice says so).
export function consentFromDigits(digits: string): RecordingConsent {
  return digits === DECLINE_KEY ? 'declined' : 'accepted'
}

const ENDED_STATUSES = new Set([
  'completed',
  'busy',
  'failed',
  'no-answer',
  'canceled',
])
export function isCallEnded(callStatus: string): boolean {
  return ENDED_STATUSES.has(callStatus)
}

export type MissedStep = 'hidden-number' | 'no-voicemail' | 'voicemail'

// A voicemail is a recording too, so refusing covers it.
export function missedStep(call: {
  callerPhone: string | null
  recordingConsent: RecordingConsent | null
}): MissedStep {
  if (!call.callerPhone) return 'hidden-number'
  return call.recordingConsent === 'accepted' ? 'voicemail' : 'no-voicemail'
}
