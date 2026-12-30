// Pure rules for a call. No I/O here, so they are unit-tested directly.
const DECLINE_KEY = '9'

export type RecordingConsent = 'accepted' | 'declined'

// Any other key, or no key at all, accepts (the notice says so).
export function consentFromDigits(digits: string): RecordingConsent {
  return digits === DECLINE_KEY ? 'declined' : 'accepted'
}

// His cell forwards the call we are ringing it with back to us. Answering it
// would ring him again, forever. Carriers don't always send ForwardedFrom.
export function isLoopedCall(input: {
  alreadyRinging: boolean // a call from the same caller is ringing his cell
  forwardedFrom: string | undefined
  cell: string | null
}): boolean {
  if (!input.alreadyRinging) return false
  return input.forwardedFrom === undefined || input.forwardedFrom === input.cell
}

// 'unknown' and 'human' keep the call connected: a doubt never cuts it off.
export function isMachine(answeredBy: string): boolean {
  return answeredBy.startsWith('machine')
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
