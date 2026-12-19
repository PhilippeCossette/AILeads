import 'dotenv/config'
import { Pool } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-serverless'
import * as schema from './schema.js'

const databaseUrl = process.env.DATABASE_URL
if (!databaseUrl) {
  throw new Error('DATABASE_URL is not set')
}

// WebSocket pool (not neon-http) so multi-step writes can use transactions.
const pool = new Pool({ connectionString: databaseUrl })

export const db = drizzle({ client: pool, schema })
