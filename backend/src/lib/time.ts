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

// "YYYY-MM-DDTHH:MM" that is a real date (31 February is not).
export function isLocalDateTime(value: string): boolean {
  if (!LOCAL_DATE_TIME.test(value)) return false
  const time = Date.parse(`${value}Z`)
  return (
    !Number.isNaN(time) && new Date(time).toISOString().slice(0, 16) === value
  )
}

// A real date in the coming year. `until` is the last moment that would suit.
export function isComingMoment(until: string, localNow: string): boolean {
  if (!isLocalDateTime(until)) return false
  const time = Date.parse(`${until}Z`)
  const now = Date.parse(`${localNow}Z`)
  return time >= now && time <= now + 365 * DAY_MS
}

// "2027-01-01T17:00" in `timezone` → the instant. Twice is enough to settle
// on the right offset, DST days included. A time skipped by the spring change
// lands on the hour after.
export function localToInstant(local: string, timezone: string): Date {
  const asUtc = Date.parse(`${local}Z`)
  let instant = asUtc
  for (let i = 0; i < 2; i++) {
    const shown = Date.parse(`${localDateTime(timezone, new Date(instant))}Z`)
    instant -= shown - asUtc
  }
  return new Date(instant)
}

// --- Callback label, in Quebec French --------------------------------------

const DAY_START = '00:00'
const DAY_END = '23:59'

// « vendredi 1er janvier », with the year when it isn't this year's.
function dayLabel(date: string, localNow: string): string {
  const day = new Date(`${date}T00:00Z`)
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('fr-CA', { timeZone: 'UTC', ...options }).format(
      day,
    )
  const number = day.getUTCDate()
  const year =
    date.slice(0, 4) === localNow.slice(0, 4) ? '' : ` ${date.slice(0, 4)}`
  return `${part({ weekday: 'long' })} ${number === 1 ? '1er' : number} ${part({ month: 'long' })}${year}`
}

// "17:00" → « 17 h », "09:30" → « 9 h 30 »
function hourLabel(hhmm: string): string {
  const [hours = '0', minutes = '00'] = hhmm.split(':')
  return minutes === '00'
    ? `${Number(hours)} h`
    : `${Number(hours)} h ${minutes}`
}

// When to call back, as a date: never « demain ». Both are local
// "YYYY-MM-DDTHH:MM" (00:00 and 23:59 mean "the whole day"). Null when there
// is neither.
export function callbackLabel(
  from: string | null,
  until: string | null,
  localNow: string,
): string | null {
  const [fromDay, fromTime] = from?.split('T') ?? []
  const [untilDay, untilTime] = until?.split('T') ?? []
  const fromHour =
    fromTime && fromTime !== DAY_START ? hourLabel(fromTime) : null
  const untilHour =
    untilTime && untilTime !== DAY_END ? hourLabel(untilTime) : null

  if (fromDay && untilDay && fromDay === untilDay) {
    const day = dayLabel(fromDay, localNow)
    if (from === until && fromHour) return `${day}, à ${fromHour}`
    if (fromHour && untilHour)
      return `${day}, entre ${fromHour} et ${untilHour}`
    if (fromHour) return `${day}, après ${fromHour}`
    if (untilHour) return `${day}, avant ${untilHour}`
    return day
  }
  const at = (day: string, hour: string | null) =>
    hour ? `${dayLabel(day, localNow)}, ${hour}` : dayLabel(day, localNow)
  if (fromDay && untilDay) {
    return `du ${at(fromDay, fromHour)} au ${at(untilDay, untilHour)}`
  }
  if (fromDay) return `à partir du ${at(fromDay, fromHour)}`
  if (untilDay) return `d'ici le ${at(untilDay, untilHour)}`
  return null
}
