// Sends the standard first SMS of missed calls when it is due. The due time is
// in the database, so a restart doesn't lose it.
import { and, eq, inArray, lte } from 'drizzle-orm'
import { db } from '../db/index.js'
import { lead, organization, phoneNumber } from '../db/schema.js'
import { smsFr } from '../lib/i18n/sms.fr.js'
import { sendToCaller } from './sms.service.js'

const SWEEP_EVERY_MS = 10_000

export async function sendDueFirstSms(now = new Date()): Promise<number> {
  // Clearing the due time in the same UPDATE claims the lead: whoever clears
  // it is the only one to text the caller.
  const claimed = await db
    .update(lead)
    .set({ firstSmsDueAt: null })
    .where(
      and(eq(lead.intakeStatus, 'in_progress'), lte(lead.firstSmsDueAt, now)),
    )
    .returning({
      id: lead.id,
      organizationId: lead.organizationId,
      callerPhone: lead.callerPhone,
    })
  if (claimed.length === 0) return 0

  const orgs = await db
    .select({
      id: organization.id,
      name: organization.name,
      number: phoneNumber.e164,
    })
    .from(organization)
    .innerJoin(phoneNumber, eq(phoneNumber.organizationId, organization.id))
    .where(
      inArray(
        organization.id,
        claimed.map((row) => row.organizationId),
      ),
    )
  for (const row of claimed) {
    const org = orgs.find((o) => o.id === row.organizationId)
    if (!org) continue
    await sendToCaller({
      orgId: org.id,
      leadId: row.id,
      from: org.number,
      to: row.callerPhone,
      body: smsFr.firstMessage({ businessName: org.name }),
    }).catch((err: unknown) => {
      // e.g. a landline: one try only, the lead stays in the dashboard.
      console.error('First SMS failed', row.id, err)
    })
  }
  return claimed.length
}

// In-process timer (started from index.ts, never in tests). Moves to a job
// queue before launch — see docs/reminders/README.md.
export function startFirstSmsSweep(): NodeJS.Timeout {
  const timer = setInterval(() => {
    sendDueFirstSms().catch((err: unknown) => {
      console.error('First SMS sweep failed', err)
    })
  }, SWEEP_EVERY_MS)
  timer.unref()
  return timer
}
