import { z } from 'zod'
import { HH_MM, toMinutes } from '../lib/time.js'

export const membershipRoles = ['owner', 'admin', 'member'] as const
export const plans = ['base', 'pro'] as const
// forward = keeps his cell, missed calls forward to us.
// business_number = publishes the number we gave him.
export const phoneSetups = ['forward', 'business_number'] as const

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

// POST /api/organization (onboarding)
export const createOrganizationInputSchema = z.object({
  name: organizationNameSchema,
  hours: businessHoursSchema,
})

// PATCH /api/organization (hours = full replacement)
export const updateOrganizationInputSchema = z
  .object({
    name: organizationNameSchema.optional(),
    hours: businessHoursSchema.optional(),
    dailyReminder: z.boolean().optional(),
    phoneSetup: z.enum(phoneSetups).optional(),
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
