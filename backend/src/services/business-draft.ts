// Checks on the profile Claude read from a website, before the owner sees
// it. Pure: no I/O, unit-tested directly.
import { FAQS_MAX, PRICE_MAX, SERVICES_MAX } from '../contracts/business.js'
import type {
  BusinessProfileDraft,
  DraftService,
  PriceUnit,
} from '../contracts/business.js'
import { SERVICE_CITIES_MAX } from '../contracts/organization.js'
import type { BusinessHoursEntry } from '../contracts/organization.js'
import { officialCityName } from '../lib/quebec-area.js'
import { HH_MM, toMinutes } from '../lib/time.js'

// What the model returns: the draft before these checks.
export type ModelDraft = {
  trade: string | null
  description: string | null
  serviceCities: string[]
  acceptsEmergencies: boolean | null
  services: {
    name: string
    priceMin: number | null
    priceMax: number | null
    priceUnit: PriceUnit | null
    note: string | null
  }[]
  faqs: { question: string; answer: string }[]
  hours: { dayOfWeek: number; opensAt: string; closesAt: string }[] | null
}

// « https://www.plomberie.ca/services » → « plomberie.ca »: fetches stay on
// this site (its subdomains included).
export function siteDomain(website: string): string {
  return new URL(website).hostname.replace(/^www\./, '')
}

// Trimmed and cut to the length the profile accepts; empty = null.
function text(value: string | null, max: number): string | null {
  const trimmed = value?.replace(/\s+/g, ' ').trim() ?? ''
  if (!trimmed) return null
  return trimmed.length <= max ? trimmed : `${trimmed.slice(0, max - 1)}…`
}

// The ways a site writes 1200: « 1200 », « 1 200 », « 1,200 », « 1.200 ».
// Digits right before or after don't count (« 11200 » is not 1200).
export function isPriceOnPages(amount: number, pages: string[]): boolean {
  const digits = String(amount)
  const grouped = digits.replace(
    /\B(?=(\d{3})+(?!\d))/g,
    '[\\s\\u00a0\\u202f,.]?',
  )
  const pattern = new RegExp(`(^|[^\\d])${grouped}([^\\d]|$)`)
  return pages.some((page) => pattern.test(page))
}

// A price only when the site writes it: both bounds found, in order.
function checkedPrice(
  service: ModelDraft['services'][number],
  pages: string[],
): Pick<DraftService, 'priceMin' | 'priceMax' | 'priceUnit'> {
  const none = { priceMin: null, priceMax: null, priceUnit: null }
  const min = service.priceMin === null ? null : Math.round(service.priceMin)
  const max = service.priceMax === null ? min : Math.round(service.priceMax)
  if (min === null || max === null) return none
  if (min < 0 || max > PRICE_MAX || min > max) return none
  if (!isPriceOnPages(min, pages) || !isPriceOnPages(max, pages)) return none
  return { priceMin: min, priceMax: max, priceUnit: service.priceUnit }
}

// « 8:00 » → « 08:00 ». Null when it isn't a 24 h time.
function hhmm(value: string): string | null {
  const padded = value.trim().replace(/^(\d):/, '0$1:')
  return HH_MM.test(padded) ? padded : null
}

// One valid range per day, Monday first. Null = no usable hours: the
// owner's own hours are never replaced by a guess.
export function checkedHours(
  hours: ModelDraft['hours'],
): BusinessHoursEntry[] | null {
  if (!hours) return null
  const byDay = new Map<number, BusinessHoursEntry>()
  for (const entry of hours) {
    const opensAt = hhmm(entry.opensAt)
    const closesAt = hhmm(entry.closesAt)
    const day = entry.dayOfWeek
    if (!Number.isInteger(day) || day < 1 || day > 7) continue
    if (!opensAt || !closesAt || byDay.has(day)) continue
    if (toMinutes(closesAt) <= toMinutes(opensAt)) continue
    byDay.set(day, { dayOfWeek: day, opensAt, closesAt })
  }
  if (byDay.size === 0) return null
  return [...byDay.values()].sort((a, b) => a.dayOfWeek - b.dayOfWeek)
}

export function cleanDraft(
  draft: ModelDraft,
  pages: string[],
): Omit<BusinessProfileDraft, 'sources'> {
  const cities: string[] = []
  for (const name of draft.serviceCities) {
    const city = officialCityName(name)
    if (city && !cities.includes(city)) cities.push(city)
  }

  const services: DraftService[] = []
  const serviceNames = new Set<string>()
  for (const service of draft.services) {
    const name = text(service.name, 80)
    if (!name || serviceNames.has(name.toLowerCase())) continue
    serviceNames.add(name.toLowerCase())
    services.push({
      name,
      ...checkedPrice(service, pages),
      note: text(service.note, 200),
    })
  }

  const faqs: BusinessProfileDraft['faqs'] = []
  for (const faq of draft.faqs) {
    const question = text(faq.question, 150)
    const answer = text(faq.answer, 400)
    if (question && answer) faqs.push({ question, answer })
  }

  return {
    trade: text(draft.trade, 60),
    description: text(draft.description, 300),
    serviceCities: cities.slice(0, SERVICE_CITIES_MAX),
    acceptsEmergencies: draft.acceptsEmergencies,
    services: services.slice(0, SERVICES_MAX),
    faqs: faqs.slice(0, FAQS_MAX),
    hours: checkedHours(draft.hours),
  }
}
