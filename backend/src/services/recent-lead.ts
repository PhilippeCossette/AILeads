import { and, desc, eq, gt } from 'drizzle-orm'
import { db } from '../db/index.js'
import { lead } from '../db/schema.js'

const REUSE_LEAD_WITHIN_MS = 24 * 60 * 60_000

// The caller's most recent lead with this organization in the last 24 h. Leads
// the handyman added himself don't count: they have no conversation.
export async function findRecentLead(orgId: string, callerPhone: string) {
  const [row] = await db
    .select()
    .from(lead)
    .where(
      and(
        eq(lead.organizationId, orgId),
        eq(lead.callerPhone, callerPhone),
        eq(lead.source, 'phone'),
        gt(lead.createdAt, new Date(Date.now() - REUSE_LEAD_WITHIN_MS)),
      ),
    )
    .orderBy(desc(lead.createdAt))
    .limit(1)
  return row ?? null
}
