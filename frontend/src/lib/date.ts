import { t } from './i18n'

// Lead times are shown in Quebec time, like the lead page.
const TIME_ZONE = 'America/Toronto'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

const relative = new Intl.RelativeTimeFormat('fr-CA', { numeric: 'auto' })
const sameYear = new Intl.DateTimeFormat('fr-CA', {
  day: 'numeric',
  month: 'short',
  timeZone: TIME_ZONE,
})
const otherYear = new Intl.DateTimeFormat('fr-CA', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: TIME_ZONE,
})
const yearFormat = new Intl.DateTimeFormat('fr-CA', {
  year: 'numeric',
  timeZone: TIME_ZONE,
})

// "à l'instant", "il y a 5 minutes", "il y a 3 heures", "hier",
// "il y a 4 jours", then the date ("12 déc." or "12 déc. 2025").
export function formatRelativeTime(date: Date, now: Date = new Date()): string {
  const elapsed = now.getTime() - date.getTime()
  if (elapsed < MINUTE) return t.leads.justNow
  if (elapsed < HOUR)
    return relative.format(-Math.floor(elapsed / MINUTE), 'minute')
  if (elapsed < DAY) return relative.format(-Math.floor(elapsed / HOUR), 'hour')
  if (elapsed < 7 * DAY)
    return relative.format(-Math.floor(elapsed / DAY), 'day')
  return yearFormat.format(date) === yearFormat.format(now)
    ? sameYear.format(date)
    : otherYear.format(date)
}
