import type {
  BusinessHoursEntry,
  CreateOrganizationInput,
} from 'backend/src/contracts/organization'
import { z } from 'zod'
import { t } from '../i18n'
import { HH_MM, toMinutes } from '../time'

const v = t.validation

// Form state: always 7 rows (Mon..Sun) with an open/closed toggle.
const dayRowSchema = z
  .object({
    dayOfWeek: z.number().int().min(1).max(7),
    open: z.boolean(),
    opensAt: z.string(),
    closesAt: z.string(),
  })
  .superRefine((day, ctx) => {
    if (!day.open) return
    const opensOk = HH_MM.test(day.opensAt)
    const closesOk = HH_MM.test(day.closesAt)
    if (!opensOk)
      ctx.addIssue({ code: 'custom', path: ['opensAt'], message: v.time })
    if (!closesOk)
      ctx.addIssue({ code: 'custom', path: ['closesAt'], message: v.time })
    if (
      opensOk &&
      closesOk &&
      toMinutes(day.closesAt) <= toMinutes(day.opensAt)
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['closesAt'],
        message: v.closesAfterOpens,
      })
    }
  })

export const organizationFormSchema = z.object({
  name: z.string().trim().min(1, v.required).max(120, v.nameMax),
  // Only asked in onboarding; the profile page edits it after.
  trade: z.string().trim().max(60, v.textMax(60)),
  days: z.array(dayRowSchema).length(7),
})

export type DayRow = z.infer<typeof dayRowSchema>
export type OrganizationFormValues = z.infer<typeof organizationFormSchema>

const DEFAULT_OPEN = { opensAt: '08:00', closesAt: '17:00' }

// Contract hours -> 7 form rows (missing day = closed). No hours = Mon–Fri 8–17.
export function toDayRows(hours: BusinessHoursEntry[] | null): DayRow[] {
  return [1, 2, 3, 4, 5, 6, 7].map((dayOfWeek) => {
    if (hours === null) {
      return { dayOfWeek, open: dayOfWeek <= 5, ...DEFAULT_OPEN }
    }
    const entry = hours.find((h) => h.dayOfWeek === dayOfWeek)
    return entry
      ? {
          dayOfWeek,
          open: true,
          opensAt: entry.opensAt,
          closesAt: entry.closesAt,
        }
      : { dayOfWeek, open: false, ...DEFAULT_OPEN }
  })
}

// Form values -> API input (typed by the backend contract: drift = type error).
export function toOrganizationInput(
  values: OrganizationFormValues,
): CreateOrganizationInput {
  return {
    name: values.name.trim(),
    hours: values.days
      .filter((day) => day.open)
      .map(({ dayOfWeek, opensAt, closesAt }) => ({
        dayOfWeek,
        opensAt,
        closesAt,
      })),
  }
}
