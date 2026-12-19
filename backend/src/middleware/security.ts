import express from 'express'
import helmet from 'helmet'
import { corsMiddleware } from './cors.js'

// Security headers + CORS. Runs first, before any body parsing.
export const securityMiddleware = [helmet(), corsMiddleware]

// JSON body parsing. Better Auth and the Stripe webhook (express.raw()) must be
// mounted BEFORE this in app.ts.
export const jsonBody = express.json()
