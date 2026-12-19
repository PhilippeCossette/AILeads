import { Router } from 'express'
import { getMe } from '../controllers/me.controller.js'
import { requireAuth } from '../middleware/require-auth.js'

export const meRouter = Router()

meRouter.get('/', requireAuth, getMe)
