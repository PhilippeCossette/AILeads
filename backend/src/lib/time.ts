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

// "mardi 14 h 05" in the organization's timezone.
export function localTime(timezone: string, now = new Date()): string {
  return new Intl.DateTimeFormat('fr-CA', {
    timeZone: timezone,
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
  }).format(now)
}
