import { z } from 'zod'

export const CITY_SEARCH_LIMIT = 10

// GET /api/places/cities?q=lav: Quebec municipalities for the city picker.
export const citySearchQuerySchema = z.object({
  q: z.string().trim().min(1).max(40),
})

export const citySearchResponseSchema = z.object({
  cities: z.array(z.string()),
})

export type CitySearchQuery = z.infer<typeof citySearchQuerySchema>
export type CitySearchResponse = z.infer<typeof citySearchResponseSchema>
