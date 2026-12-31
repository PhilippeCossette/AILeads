import { z } from 'zod'
import { officialCityName } from '../lib/quebec-area.js'
import { HH_MM, toMinutes } from '../lib/time.js'

export const membershipRoles = ['owner', 'admin', 'member'] as const
export const plans = ['base', 'pro'] as const
// forward = keeps his cell, missed calls forward to us.
// business_number = publishes the number we gave him.
export const phoneSetups = ['forward', 'business_number'] as const
// The time zones a Canadian business can be in. Every date the assistant
// reads or writes is in this zone.
export const timezones = [
  'America/Toronto', // Québec, Ontario (Est)
  'America/Halifax', // Atlantique, Îles-de-la-Madeleine
  'America/Blanc-Sablon', // Basse-Côte-Nord, no DST
  'America/St_Johns',
  'America/Winnipeg',
  'America/Regina',
  'America/Edmonton',
  'America/Vancouver',
] as const
export const SERVICE_CITIES_MAX = 40

const timeSchema = z.string().regex(HH_MM, 'Time must be HH:MM (24h)')

// One opening range per day. 1 = Monday … 7 = Sunday. Closed days are omitted.
export const businessHoursEntrySchema = z
  .object({
    dayOfWeek: z.number().int().min(1).max(7),
    opensAt: timeSchema,
    closesAt: timeSchema,
  })
  .refine((h) => toMinutes(h.closesAt) > toMinutes(h.opensAt), {
    message: 'closesAt must be after opensAt',
    path: ['closesAt'],
  })

export const businessHoursSchema = z
  .array(businessHoursEntrySchema)
  .max(7)
  .refine(
    (hours) => new Set(hours.map((h) => h.dayOfWeek)).size === hours.length,
    {
      message: 'Each day can only appear once',
    },
  )

const organizationNameSchema = z.string().trim().min(1).max(120)

// An empty field is saved as null.
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .transform((value) => value || null)

// « monsite.ca » → « https://monsite.ca/ ». http(s) only.
const websiteSchema = z
  .string()
  .trim()
  .max(200)
  .nullable()
  .transform((value, ctx) => {
    if (!value) return null
    const withScheme = /^https?:\/\//i.test(value) ? value : `https://${value}`
    try {
      const url = new URL(withScheme)
      if (url.hostname.includes('.')) return url.toString()
    } catch {
      // reported below
    }
    ctx.addIssue({ code: 'custom', message: 'Invalid website' })
    return z.NEVER
  })

// Official names, without duplicates. An unknown city is refused by name.
const serviceCitiesSchema = z
  .array(z.string().trim().min(1).max(80))
  .max(SERVICE_CITIES_MAX)
  .transform((names, ctx) => {
    const cities: string[] = []
    for (const name of names) {
      const city = officialCityName(name)
      if (!city) {
        ctx.addIssue({ code: 'custom', message: `Unknown city: ${name}` })
        return z.NEVER
      }
      if (!cities.includes(city)) cities.push(city)
    }
    return cities
  })

// POST /api/organization (onboarding)
export const createOrganizationInputSchema = z.object({
  name: organizationNameSchema,
  hours: businessHoursSchema,
  timezone: z.enum(timezones).optional(),
  trade: optionalText(60).optional(),
})

// PATCH /api/organization (hours = full replacement)
export const updateOrganizationInputSchema = z
  .object({
    name: organizationNameSchema.optional(),
    hours: businessHoursSchema.optional(),
    dailyReminder: z.boolean().optional(),
    phoneSetup: z.enum(phoneSetups).optional(),
    // What the assistant knows about the business.
    timezone: z.enum(timezones).optional(),
    trade: optionalText(60).optional(),
    website: websiteSchema.optional(),
    description: optionalText(300).optional(),
    serviceCities: serviceCitiesSchema.optional(),
    acceptsEmergencies: z.boolean().optional(),
  })
  .refine(
    (input) => Object.values(input).some((value) => value !== undefined),
    { message: 'Nothing to update' },
  )

export const organizationResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  timezone: z.string(),
  plan: z.enum(plans).nullable(),
  role: z.enum(membershipRoles),
  // End-of-day SMS asking for the calls he answered himself.
  dailyReminder: z.boolean(),
  phoneSetup: z.enum(phoneSetups).nullable(),
  // null while the setup wizard isn't finished.
  onboardingCompletedAt: z.string().nullable(),
  trade: z.string().nullable(),
  website: z.string().nullable(),
  description: z.string().nullable(),
  // Empty = all of Quebec.
  serviceCities: z.array(z.string()),
  acceptsEmergencies: z.boolean(),
  hours: z.array(
    z.object({
      dayOfWeek: z.number().int(),
      opensAt: z.string(),
      closesAt: z.string(),
    }),
  ),
})

export type BusinessHoursEntry = z.infer<typeof businessHoursEntrySchema>
export type CreateOrganizationInput = z.infer<
  typeof createOrganizationInputSchema
>
export type UpdateOrganizationInput = z.infer<
  typeof updateOrganizationInputSchema
>
export type OrganizationResponse = z.infer<typeof organizationResponseSchema>
export type MembershipRole = (typeof membershipRoles)[number]
export type PhoneSetup = (typeof phoneSetups)[number]
export type Plan = (typeof plans)[number]
export type Timezone = (typeof timezones)[number]
