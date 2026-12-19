import { Router } from 'express'
import { healthRouter } from './health.routes.js'

// Every resource router is mounted here; app.ts mounts this under /api.
export const apiRouter = Router()

apiRouter.use('/health', healthRouter)
