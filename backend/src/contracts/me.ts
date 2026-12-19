import { z } from 'zod'

// GET /api/me (requires a session cookie)
export const meResponseSchema = z.object({
  id: z.string(),
  email: z.email(),
  name: z.string(),
})
export type MeResponse = z.infer<typeof meResponseSchema>
