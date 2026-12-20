// SMS to callers: never to someone who opted out, and every message is kept
// on the lead's conversation.
import { and, eq } from 'drizzle-orm'
import { db } from '../db/index.js'
import { leadMessage, smsOptOut } from '../db/schema.js'
import * as twilioService from './twilio.service.js'

type Executor = Pick<typeof db, 'select' | 'insert'>

export async function isOptedOut(
  orgId: string,
  phone: string,
  executor: Executor = db,
): Promise<boolean> {
  const [row] = await executor
    .select({ phone: smsOptOut.phone })
    .from(smsOptOut)
    .where(and(eq(smsOptOut.organizationId, orgId), eq(smsOptOut.phone, phone)))
  return row !== undefined
}

export async function recordOptOut(orgId: string, phone: string) {
  await db
    .insert(smsOptOut)
    .values({ organizationId: orgId, phone })
    .onConflictDoNothing()
}

// Returns false (and sends nothing) if the caller opted out.
export async function sendToCaller(
  msg: {
    orgId: string
    leadId: string
    from: string
    to: string
    body: string
  },
  executor: Executor = db,
): Promise<boolean> {
  if (await isOptedOut(msg.orgId, msg.to, executor)) return false
  const sid = await twilioService.sendSms(msg.from, msg.to, msg.body)
  await executor.insert(leadMessage).values({
    leadId: msg.leadId,
    direction: 'outbound',
    body: msg.body,
    twilioSid: sid,
  })
  return true
}
