import { Pool } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-serverless'
import { env } from '../lib/env.js'
import * as schema from './schema.js'

// WebSocket pool (not neon-http) so multi-step writes can use transactions.
const pool = new Pool({ connectionString: env.DATABASE_URL })

export const db = drizzle({ client: pool, schema })
