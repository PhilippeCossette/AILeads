// "HH:MM" (24h) helpers. Same rules as backend/src/lib/time.ts (runtime code
// can't be imported from backend).
export const HH_MM = /^([01]\d|2[0-3]):[0-5]\d$/

export function toMinutes(hhmm: string): number {
  const [hours = 0, minutes = 0] = hhmm.split(':').map(Number)
  return hours * 60 + minutes
}
