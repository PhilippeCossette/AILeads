import { Router } from 'express'
import { citySearchQuerySchema } from '../contracts/place.js'
import { searchCityNames } from '../controllers/place.controller.js'
import { requireAuth } from '../middleware/require-auth.js'
import { validate } from '../middleware/validate.js'

// The official list of Quebec places. No business data.
export const placeRouter = Router()

placeRouter.get(
  '/cities',
  requireAuth,
  validate({ query: citySearchQuerySchema }),
  searchCityNames,
)
