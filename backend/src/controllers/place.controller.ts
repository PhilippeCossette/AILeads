import type { Request, Response } from 'express'
import type { CitySearchResponse } from '../contracts/place.js'
import { CITY_SEARCH_LIMIT, citySearchQuerySchema } from '../contracts/place.js'
import { searchCities } from '../lib/quebec-area.js'

export function searchCityNames(
  req: Request,
  res: Response<CitySearchResponse>,
) {
  // Already validated by the route; parsed again only to get its type.
  const { q } = citySearchQuerySchema.parse(req.query)
  res.json({ cities: searchCities(q, CITY_SEARCH_LIMIT) })
}
