import 'dotenv/config'
import { z } from 'zod'

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(3001),
  FRONTEND_URL: z.url().default('http://localhost:3000'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is not set'),
  BETTER_AUTH_SECRET: z
    .string()
    .min(32, 'BETTER_AUTH_SECRET must be at least 32 characters'),
  BETTER_AUTH_URL: z.url().default('http://localhost:3001'),
  // Twilio: number purchase, SMS, voice. Webhook signatures are checked with the token.
  TWILIO_ACCOUNT_SID: z
    .string()
    .startsWith('AC', 'TWILIO_ACCOUNT_SID is not set'),
  TWILIO_AUTH_TOKEN: z.string().min(1, 'TWILIO_AUTH_TOKEN is not set'),
  // Public URL Twilio calls (dev: the ngrok tunnel to this server). No trailing slash.
  PUBLIC_API_URL: z.url().transform((url) => url.replace(/\/+$/, '')),
  // Voice to text. Empty = no transcription: callers get the standard texts.
  DEEPGRAM_API_KEY: z.string().default(''),
  ANTHROPIC_API_KEY: z.string().min(1, 'ANTHROPIC_API_KEY is not set'),
  ANTHROPIC_MODEL: z.string().min(1).default('claude-sonnet-5-6'),
})

export const env = envSchema.parse(process.env)
