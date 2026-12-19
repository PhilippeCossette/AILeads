import { Router } from 'express'
import { healthRouter } from './health.routes.js'
import { meRouter } from './me.routes.js'

// Every resource router is mounted here; app.ts mounts this under /api.
export const apiRouter = Router()

apiRouter.use('/health', healthRouter)
apiRouter.use('/me', meRouter)
