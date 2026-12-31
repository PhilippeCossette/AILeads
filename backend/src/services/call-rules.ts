// Pure rules for a call. No I/O here, so they are unit-tested directly.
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
