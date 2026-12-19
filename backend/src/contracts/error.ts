import { z } from 'zod'

// Shape of every error response from the API.
export const errorResponseSchema = z.object({ error: z.string() })
export type ErrorResponse = z.infer<typeof errorResponseSchema>
