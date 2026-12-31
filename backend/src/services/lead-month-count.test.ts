// The monthly count against a real (in-memory) Postgres.
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../db/index.js', async () => ({
  db: await (await import('../test/db.js')).createTestDb(),
}))

import { db } from '../db/index.js'
import { lead, organization } from '../db/schema.js'
import { getLeadSummary } from './lead.service.js'

beforeEach(async () => {
  await db.delete(organization)
  await db.insert(organization).values({ id: 'o', name: 'Tremblay' })
})

describe('getLeadSummary', () => {
  it('an abusive conversation does not count toward the month', async () => {
    const phone = '+15145550001'
    await db.insert(lead).values([
      { organizationId: 'o', callerPhone: phone },
      { organizationId: 'o', callerPhone: phone, flags: ['off_topic'] },
      { organizationId: 'o', callerPhone: phone, flags: ['abusive'] },
      {
        organizationId: 'o',
        callerPhone: phone,
        flags: ['off_topic', 'abusive'],
      },
    ])
    const summary = await getLeadSummary('o')
    expect(summary.monthCount).toBe(2)
    // Still listed, with its status.
    expect(summary.byStatus.new).toBe(4)
  })
})
