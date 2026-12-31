import { z } from 'zod'

// What the assistant knows about the business, as lists the owner edits.
// The single fields (trade, cities…) are on the organization.

export const priceUnits = ['job', 'hour', 'visit'] as const
export const SERVICES_MAX = 30
export const FAQS_MAX = 20
export const PRICE_MAX = 100_000

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .transform((value) => value || null)

const priceSchema = z.number().int().min(0).max(PRICE_MAX).nullable()

// A row without an id is new. A row left out of the list is deleted.
export const businessServiceInputSchema = z
  .object({
    id: z.uuid().optional(),
    name: z.string().trim().min(1).max(80),
    offered: z.boolean(),
    // Both or neither. Equal = a fixed price; different = « entre … et … ».
    priceMin: priceSchema,
    priceMax: priceSchema,
    priceUnit: z.enum(priceUnits).nullable(),
    note: optionalText(200),
  })
  .refine((s) => (s.priceMin === null) === (s.priceMax === null), {
    message: 'Give both prices or none',
    path: ['priceMax'],
  })
  .refine(
    (s) =>
      s.priceMin === null || s.priceMax === null || s.priceMin <= s.priceMax,
    { message: 'priceMax must be at least priceMin', path: ['priceMax'] },
  )

// PUT /api/business/services: the whole list, in display order.
export const putBusinessServicesInputSchema = z.object({
  services: z.array(businessServiceInputSchema).max(SERVICES_MAX),
})

export const businessServiceSchema = z.object({
  id: z.string(),
  name: z.string(),
  offered: z.boolean(),
  priceMin: z.number().int().nullable(),
  priceMax: z.number().int().nullable(),
  priceUnit: z.enum(priceUnits).nullable(),
  note: z.string().nullable(),
})

export const businessServicesResponseSchema = z.object({
  services: z.array(businessServiceSchema),
})

// No id: the list is replaced as a whole (nothing links to a question).
export const businessFaqInputSchema = z.object({
  question: z.string().trim().min(1).max(150),
  answer: z.string().trim().min(1).max(400),
})

// PUT /api/business/faqs: the whole list, in display order.
export const putBusinessFaqsInputSchema = z.object({
  faqs: z.array(businessFaqInputSchema).max(FAQS_MAX),
})

export const businessFaqSchema = z.object({
  id: z.string(),
  question: z.string(),
  answer: z.string(),
})

export const businessFaqsResponseSchema = z.object({
  faqs: z.array(businessFaqSchema),
})

export type PriceUnit = (typeof priceUnits)[number]
export type BusinessServiceInput = z.infer<typeof businessServiceInputSchema>
export type PutBusinessServicesInput = z.infer<
  typeof putBusinessServicesInputSchema
>
export type BusinessService = z.infer<typeof businessServiceSchema>
export type BusinessServicesResponse = z.infer<
  typeof businessServicesResponseSchema
>
export type BusinessFaqInput = z.infer<typeof businessFaqInputSchema>
export type PutBusinessFaqsInput = z.infer<typeof putBusinessFaqsInputSchema>
export type BusinessFaq = z.infer<typeof businessFaqSchema>
export type BusinessFaqsResponse = z.infer<typeof businessFaqsResponseSchema>

// --- POST /api/business/suggest: a profile read from the owner's website ---

// « monsite.ca » → « https://monsite.ca/ ». A public site: no IP, no localhost.
export const businessSuggestInputSchema = z.object({
  website: z
    .string()
    .trim()
    .min(1)
    .max(200)
    .transform((value, ctx) => {
      const withScheme = /^https?:\/\//i.test(value)
        ? value
        : `https://${value}`
      try {
        const url = new URL(withScheme)
        const host = url.hostname
        const isIp = /^[\d.]+$/.test(host) || host.startsWith('[')
        if (host.includes('.') && !isIp && !host.endsWith('.localhost')) {
          return url.toString()
        }
      } catch {
        // reported below
      }
      ctx.addIssue({ code: 'custom', message: 'Invalid website' })
      return z.NEVER
    }),
})

// Suggestions only: nothing is saved. Same fields as the profile, empty when
// the site doesn't say, plus the pages that were read.
export const businessProfileDraftSchema = z.object({
  trade: z.string().nullable(),
  description: z.string().nullable(),
  serviceCities: z.array(z.string()),
  acceptsEmergencies: z.boolean().nullable(),
  services: z.array(
    z.object({
      name: z.string(),
      priceMin: z.number().int().nullable(),
      priceMax: z.number().int().nullable(),
      priceUnit: z.enum(priceUnits).nullable(),
      note: z.string().nullable(),
    }),
  ),
  faqs: z.array(z.object({ question: z.string(), answer: z.string() })),
  // Opening hours as the profile stores them (closed days left out), or
  // null when the site gives none.
  hours: z
    .array(
      z.object({
        dayOfWeek: z.number().int(),
        opensAt: z.string(),
        closesAt: z.string(),
      }),
    )
    .nullable(),
  sources: z.array(z.string()),
})

export type BusinessSuggestInput = z.infer<typeof businessSuggestInputSchema>
export type BusinessProfileDraft = z.infer<typeof businessProfileDraftSchema>
export type DraftService = BusinessProfileDraft['services'][number]
