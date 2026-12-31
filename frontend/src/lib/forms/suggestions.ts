// What the AI read on his website, merged into the forms: only into empty
// fields, and only items he doesn't have yet. Nothing here saves anything.
import type {
  BusinessProfileDraft,
  DraftService,
} from 'backend/src/contracts/business'
import type {
  BusinessHoursEntry,
  OrganizationResponse,
} from 'backend/src/contracts/organization'
import { FAQS_MAX, SERVICES_MAX, SERVICE_CITIES_MAX } from './business'
import type { FaqRow, ServiceRow } from './business'

const key = (value: string) => value.trim().toLocaleLowerCase('fr-CA')

export const suggestableProfileFields = ['trade', 'description'] as const
export type SuggestableProfileField = (typeof suggestableProfileFields)[number]

// A service read on his site, as a form row marked « Suggestion IA ».
export function suggestedServiceRow(service: DraftService): ServiceRow {
  const { priceMin, priceMax } = service
  const priced = priceMin !== null && priceMax !== null
  return {
    name: service.name,
    offered: true,
    priceKind: !priced ? 'none' : priceMin === priceMax ? 'fixed' : 'range',
    priceMin: priced ? String(priceMin) : '',
    priceMax: priced ? String(priceMax) : '',
    priceUnit: service.priceUnit ?? 'job',
    note: service.note ?? '',
    suggested: true,
  }
}

// The services he doesn't have yet (by name), within the limit.
export function newServices(
  current: { name: string }[],
  services: DraftService[],
): DraftService[] {
  const names = new Set(current.map((row) => key(row.name)))
  const room = Math.max(0, SERVICES_MAX - current.length)
  return services
    .filter((service) => !names.has(key(service.name)))
    .slice(0, room)
}

// The questions he doesn't have yet, within the limit.
export function newFaqs(
  current: { question: string }[],
  faqs: BusinessProfileDraft['faqs'],
): BusinessProfileDraft['faqs'] {
  const questions = new Set(current.map((row) => key(row.question)))
  const room = Math.max(0, FAQS_MAX - current.length)
  return faqs.filter((faq) => !questions.has(key(faq.question))).slice(0, room)
}

export function withSuggestedServices(
  rows: ServiceRow[],
  services: DraftService[],
): ServiceRow[] {
  return [...rows, ...newServices(rows, services).map(suggestedServiceRow)]
}

export function withSuggestedFaqs(
  rows: FaqRow[],
  faqs: BusinessProfileDraft['faqs'],
): FaqRow[] {
  const added = newFaqs(rows, faqs).map((faq): FaqRow => ({
    ...faq,
    suggested: true,
  }))
  return [...rows, ...added]
}

// The cities he doesn't have yet, within the limit.
export function suggestedCities(current: string[], draft: string[]): string[] {
  const room = Math.max(0, SERVICE_CITIES_MAX - current.length)
  return draft.filter((city) => !current.includes(city)).slice(0, room)
}

// Same days and times, whatever the order.
export function sameHours(
  a: BusinessHoursEntry[],
  b: BusinessHoursEntry[],
): boolean {
  const sorted = (hours: BusinessHoursEntry[]) =>
    [...hours]
      .sort((x, y) => x.dayOfWeek - y.dayOfWeek)
      .map((h) => `${h.dayOfWeek} ${h.opensAt}-${h.closesAt}`)
      .join(',')
  return sorted(a) === sorted(b)
}

// The hours read on his site, unless they are the ones he already has.
export function suggestedHours(
  draft: BusinessHoursEntry[] | null,
  saved: BusinessHoursEntry[],
): BusinessHoursEntry[] | null {
  return draft && !sameHours(draft, saved) ? draft : null
}

// How many suggestions the draft adds to what he saved (0 = nothing new).
export function countSuggestions(
  draft: BusinessProfileDraft,
  saved: {
    org: Pick<
      OrganizationResponse,
      'trade' | 'description' | 'serviceCities' | 'acceptsEmergencies' | 'hours'
    >
    services: { name: string }[]
    faqs: { question: string }[]
  },
): number {
  const { org } = saved
  const fields = suggestableProfileFields.filter(
    (name) => draft[name] && !org[name]?.trim(),
  ).length
  const emergencies =
    draft.acceptsEmergencies && !org.acceptsEmergencies ? 1 : 0
  const hours = suggestedHours(draft.hours, org.hours) ? 1 : 0
  return (
    fields +
    emergencies +
    hours +
    suggestedCities(org.serviceCities, draft.serviceCities).length +
    newServices(saved.services, draft.services).length +
    newFaqs(saved.faqs, draft.faqs).length
  )
}
