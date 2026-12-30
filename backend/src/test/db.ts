import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import * as schema from '../db/schema.js'

// Test helper: an empty in-memory Postgres with our real migrations. Use it to
// replace db/index.js:
//   vi.mock('../db/index.js', async () => ({
//     db: await (await import('../test/db.js')).createTestDb(),
//   }))
export async function createTestDb() {
  const db = drizzle({ client: new PGlite(), schema })
  await migrate(db, { migrationsFolder: './drizzle' })
  return db
}
