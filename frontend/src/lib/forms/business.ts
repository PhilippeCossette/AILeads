import type {
  BusinessFaq,
  BusinessService,
  PriceUnit,
  PutBusinessFaqsInput,
  PutBusinessServicesInput,
} from 'backend/src/contracts/business'
import type {
  OrganizationResponse,
  Timezone,
  UpdateOrganizationInput,
} from 'backend/src/contracts/organization'
import { z } from 'zod'
import { t } from '../i18n'

// Client-side validation for UX only; the backend is the real validation.
// Same limits as backend/src/contracts/business.ts and organization.ts.
const v = t.validation
export const SERVICES_MAX = 30
export const FAQS_MAX = 20
export const SERVICE_CITIES_MAX = 40
export const DESCRIPTION_MAX = 300
const PRICE_MAX = 100_000

export const timezones = Object.keys(t.business.timezones) as Timezone[]
export const DEFAULT_TIMEZONE: Timezone = 'America/Toronto'

// The browser's zone when it is a Canadian one we offer (onboarding).
export function browserTimezone(): Timezone {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
  return timezones.find((tz) => tz === zone) ?? DEFAULT_TIMEZONE
}

const text = (max: number) => z.string().trim().max(max, v.textMax(max))

// --- Profile (PATCH /api/organization) ---

// « monsite.ca » is fine: the server adds https://.
const isWebsite = (site: string) =>
  /^(https?:\/\/)?[^\s/.]+(\.[^\s/.]+)+(\/\S*)?$/i.test(site)

export const profileFormSchema = z.object({
  trade: text(60),
  website: z
    .string()
    .trim()
    .max(200, v.textMax(200))
    .refine((site) => site === '' || isWebsite(site), { message: v.website }),
  description: text(DESCRIPTION_MAX),
  timezone: z.enum(timezones as [Timezone, ...Timezone[]]),
})
export type ProfileFormValues = z.infer<typeof profileFormSchema>

type Profile = Pick<
  OrganizationResponse,
  'trade' | 'website' | 'description' | 'timezone'
>

export function toProfileFormValues(org: Profile): ProfileFormValues {
  return {
    trade: org.trade ?? '',
    website: org.website ?? '',
    description: org.description ?? '',
    timezone: timezones.find((tz) => tz === org.timezone) ?? DEFAULT_TIMEZONE,
  }
}

export function toProfileInput(
  values: ProfileFormValues,
): UpdateOrganizationInput {
  return {
    trade: values.trade.trim() || null,
    website: values.website.trim() || null,
    description: values.description.trim() || null,
    timezone: values.timezone,
  }
}

// The site the AI reads to pre-fill the profile (POST /api/business/suggest).
export const prefillFormSchema = z.object({
  website: z
    .string()
    .trim()
    .min(1, v.required)
    .max(200, v.textMax(200))
    .refine(isWebsite, { message: v.website }),
})

// --- Services and prices (PUT /api/business/services) ---

// fixed = one price; range = « entre … et … » when he isn't sure.
export const priceKinds = ['none', 'fixed', 'range'] as const
export type PriceKind = (typeof priceKinds)[number]
export const priceUnits = [
  'job',
  'hour',
  'visit',
] as const satisfies readonly PriceUnit[]

// « 1 500 $ » → 1500. Whole dollars only.
export function parsePrice(value: string): number | null {
  const digits = value.replace(/[\s$]/g, '')
  if (!/^\d+$/.test(digits)) return null
  const price = Number(digits)
  return price <= PRICE_MAX ? price : null
}

const serviceRowSchema = z
  .object({
    id: z.string().optional(),
    name: z.string().trim().min(1, v.required).max(80, v.textMax(80)),
    offered: z.boolean(),
    priceKind: z.enum(priceKinds),
    priceMin: z.string(),
    priceMax: z.string(),
    priceUnit: z.enum(priceUnits),
    note: text(200),
    // Read on his website by the AI; not saved until he accepts it.
    suggested: z.boolean().optional(),
  })
  .superRefine((row, ctx) => {
    if (!row.offered || row.priceKind === 'none') return
    const min = parsePrice(row.priceMin)
    if (min === null) {
      ctx.addIssue({ code: 'custom', path: ['priceMin'], message: v.price })
    }
    if (row.priceKind !== 'range') return
    const max = parsePrice(row.priceMax)
    if (max === null) {
      ctx.addIssue({ code: 'custom', path: ['priceMax'], message: v.price })
    } else if (min !== null && max < min) {
      ctx.addIssue({
        code: 'custom',
        path: ['priceMax'],
        message: v.priceOrder,
      })
    }
  })

export const servicesFormSchema = z.object({
  services: z.array(serviceRowSchema).max(SERVICES_MAX),
})
export type ServiceRow = z.infer<typeof serviceRowSchema>
export type ServicesFormValues = z.infer<typeof servicesFormSchema>

export const emptyServiceRow = (): ServiceRow => ({
  name: '',
  offered: true,
  priceKind: 'none',
  priceMin: '',
  priceMax: '',
  priceUnit: 'job',
  note: '',
})

export function toServiceRows(services: BusinessService[]): ServiceRow[] {
  return services.map((service) => ({
    id: service.id,
    name: service.name,
    offered: service.offered,
    priceKind:
      service.priceMin === null
        ? 'none'
        : service.priceMin === service.priceMax
          ? 'fixed'
          : 'range',
    priceMin: service.priceMin === null ? '' : String(service.priceMin),
    priceMax: service.priceMax === null ? '' : String(service.priceMax),
    priceUnit: service.priceUnit ?? 'job',
    note: service.note ?? '',
  }))
}

// A service he doesn't offer has no price. AI suggestions he hasn't
// accepted are left out.
export function toServicesInput(
  values: ServicesFormValues,
): PutBusinessServicesInput {
  return {
    services: values.services
      .filter((row) => !row.suggested)
      .map((row) => {
        const priced = row.offered && row.priceKind !== 'none'
        const min = priced ? parsePrice(row.priceMin) : null
        const max =
          priced && row.priceKind === 'range' ? parsePrice(row.priceMax) : min
        return {
          ...(row.id ? { id: row.id } : {}),
          name: row.name.trim(),
          offered: row.offered,
          priceMin: min,
          priceMax: max,
          priceUnit: min === null ? null : row.priceUnit,
          note: row.note.trim() || null,
        }
      }),
  }
}

// --- Questions (PUT /api/business/faqs) ---

const faqRowSchema = z.object({
  question: z.string().trim().min(1, v.required).max(150, v.textMax(150)),
  answer: z.string().trim().min(1, v.required).max(400, v.textMax(400)),
  // Read on his website by the AI; not saved until he accepts it.
  suggested: z.boolean().optional(),
})

export const faqsFormSchema = z.object({
  faqs: z.array(faqRowSchema).max(FAQS_MAX),
})
export type FaqRow = z.infer<typeof faqRowSchema>
export type FaqsFormValues = z.infer<typeof faqsFormSchema>

export const emptyFaqRow = (): FaqRow => ({ question: '', answer: '' })

export function toFaqRows(faqs: BusinessFaq[]): FaqRow[] {
  return faqs.map(({ question, answer }) => ({ question, answer }))
}

// AI suggestions he hasn't accepted are left out.
export function toFaqsInput(values: FaqsFormValues): PutBusinessFaqsInput {
  return {
    faqs: values.faqs
      .filter((row) => !row.suggested)
      .map((row) => ({
        question: row.question.trim(),
        answer: row.answer.trim(),
      })),
  }
}
