import { Router } from 'express'
import { toNodeHandler } from 'better-auth/node'
import { auth } from '../lib/auth.js'

// Better Auth handles everything under /api/auth (sign-up, sign-in, session...).
// Mounted without a prefix so Better Auth sees the full URL, and BEFORE
// express.json() because it reads the raw request body itself.
export const authRouter = Router()

authRouter.all('/api/auth/{*splat}', toNodeHandler(auth))
