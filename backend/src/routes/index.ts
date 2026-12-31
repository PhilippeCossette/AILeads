import { Router } from 'express'
import { assistantRouter } from './assistant.routes.js'
import { businessRouter } from './business.routes.js'
import { healthRouter } from './health.routes.js'
import { leadRouter } from './lead.routes.js'
import { meRouter } from './me.routes.js'
import { organizationRouter } from './organization.routes.js'
import { phoneNumberRouter } from './phone-number.routes.js'
import { placeRouter } from './place.routes.js'
import { twilioRouter } from './twilio.routes.js'

// Every resource router is mounted here; app.ts mounts this under /api.
export const apiRouter = Router()

apiRouter.use('/health', healthRouter)
apiRouter.use('/me', meRouter)
apiRouter.use('/organization', organizationRouter)
apiRouter.use('/business', businessRouter)
apiRouter.use('/assistant', assistantRouter)
apiRouter.use('/places', placeRouter)
apiRouter.use('/phone-number', phoneNumberRouter)
apiRouter.use('/leads', leadRouter)
apiRouter.use('/twilio', twilioRouter)
