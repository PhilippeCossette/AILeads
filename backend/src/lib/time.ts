// "HH:MM" (24h) helpers for business hours.
export const HH_MM = /^([01]\d|2[0-3]):[0-5]\d$/

export function toMinutes(hhmm: string): number {
  const [hours = 0, minutes = 0] = hhmm.split(':').map(Number)
  return hours * 60 + minutes
}

// Postgres `time` comes back as "HH:MM:SS"; the API uses "HH:MM".
export function toHHMM(pgTime: string): string {
  return pgTime.slice(0, 5)
}
