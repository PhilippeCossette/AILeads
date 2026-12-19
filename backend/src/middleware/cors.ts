import cors from 'cors'
import { env } from '../lib/env.js'

// Only the frontend origin may call the API, with cookies (credentials).
export const corsMiddleware = cors({
  origin: env.FRONTEND_URL,
  credentials: true,
})
