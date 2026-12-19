import express from 'express'
import { errorHandler, notFoundHandler } from './middleware/error.js'
import { jsonBody, securityMiddleware } from './middleware/security.js'
import { apiRouter } from './routes/index.js'

const app = express()

app.use(securityMiddleware)
app.use(jsonBody)
app.use('/api', apiRouter)
app.use(notFoundHandler)
app.use(errorHandler)

export default app
