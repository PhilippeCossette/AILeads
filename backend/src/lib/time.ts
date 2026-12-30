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

// "2026-12-29T14:05" in the organization's timezone. Compares as text.
export function localDateTime(timezone: string, now = new Date()): string {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: timezone,
    dateStyle: 'short',
    timeStyle: 'short',
  })
    .format(now)
    .replace(' ', 'T')
}

const DAY_MS = 24 * 60 * 60_000

// "mardi 2026-12-29", then the following days: models are bad at working out
// which date « vendredi prochain » is.
export function calendar(localNow: string, days: number): string[] {
  const start = Date.parse(`${localNow.slice(0, 10)}T00:00Z`)
  const weekday = new Intl.DateTimeFormat('fr-CA', {
    timeZone: 'UTC',
    weekday: 'long',
  })
  return Array.from({ length: days }, (_, i) => {
    const day = new Date(start + i * DAY_MS)
    return `${weekday.format(day)} ${day.toISOString().slice(0, 10)}`
  })
}

const LOCAL_DATE_TIME = /^\d{4}-\d{2}-\d{2}T([01]\d|2[0-3]):[0-5]\d$/

// A real date in the coming year. `until` is the last moment that would suit.
export function isComingMoment(until: string, localNow: string): boolean {
  if (!LOCAL_DATE_TIME.test(until)) return false
  const time = Date.parse(`${until}Z`)
  // 31 February parses as 3 March, or not at all.
  if (Number.isNaN(time)) return false
  if (new Date(time).toISOString().slice(0, 16) !== until) return false
  const now = Date.parse(`${localNow}Z`)
  return time >= now && time <= now + 365 * DAY_MS
}
