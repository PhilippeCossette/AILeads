import { z } from 'zod'
import { membershipRoles } from './organization.js'

// GET /api/me (requires a session cookie)
export const meResponseSchema = z.object({
  id: z.string(),
  email: z.email(),
  name: z.string(),
  emailVerified: z.boolean(),
  // null until onboarding created the business
  organization: z
    .object({
      id: z.string(),
      name: z.string(),
      role: z.enum(membershipRoles),
      // false while the setup wizard isn't finished
      onboardingCompleted: z.boolean(),
    })
    .nullable(),
})
export type MeResponse = z.infer<typeof meResponseSchema>
