// Lead summary SMS to the handyman's verified cell, and the sweep that closes
// conversations where the caller went quiet.
import { and, eq, isNotNull, isNull, lt } from 'drizzle-orm'
import { db } from '../db/index.js'
import {
  businessService,
  lead,
  organization,
  phoneNumber,
} from '../db/schema.js'
import { env } from '../lib/env.js'
import { smsFr } from '../lib/i18n/sms.fr.js'
import * as twilioService from './twilio.service.js'

const QUIET_AFTER_MS = 10 * 60_000
const SWEEP_EVERY_MS = 60_000

export function leadUrl(leadId: string): string {
  return `${env.FRONTEND_URL}/leads/${leadId}`
}

export function newLeadUrl(): string {
  return `${env.FRONTEND_URL}/leads/new`
}

// Where to text the handyman: his verified cell, from his Twilio number.
async function alertRoute(
  orgId: string,
): Promise<{ from: string; to: string } | null> {
  const [row] = await db
    .select({ to: organization.alertPhone, from: phoneNumber.e164 })
    .from(organization)
    .innerJoin(phoneNumber, eq(phoneNumber.organizationId, organization.id))
    .where(
      and(
        eq(organization.id, orgId),
        isNotNull(organization.alertPhoneVerifiedAt),
      ),
    )
  return row?.to ? { from: row.from, to: row.to } : null
}

// Sends the summary once per lead. Does nothing without a verified cell.
export async function sendLeadSummary(leadId: string): Promise<void> {
  const [current] = await db
    .select({ organizationId: lead.organizationId })
    .from(lead)
    .where(eq(lead.id, leadId))
  if (!current) return
  const route = await alertRoute(current.organizationId)
  if (!route) return

  // Claim the summary atomically so two closers can't both send it.
  const [claimed] = await db
    .update(lead)
    .set({ summarySentAt: new Date() })
    .where(and(eq(lead.id, leadId), isNull(lead.summarySentAt)))
    .returning()
  if (!claimed) return

  const link = claimed.voicemailRecordingSid ? leadUrl(claimed.id) : null
  const [service] = claimed.serviceId
    ? await db
        .select({ name: businessService.name })
        .from(businessService)
        .where(eq(businessService.id, claimed.serviceId))
    : []
  try {
    await twilioService.sendSms(
      route.from,
      route.to,
      smsFr.leadSummary(
        { ...claimed, serviceName: service?.name ?? null },
        link,
      ),
    )
  } catch (err) {
    // Release the claim so a later close (or voicemail) can retry.
    await db
      .update(lead)
      .set({ summarySentAt: null })
      .where(eq(lead.id, leadId))
    throw err
  }
}

// A voicemail that arrives after the summary gets its own short SMS.
export async function sendVoicemailNotice(leadId: string): Promise<void> {
  const [row] = await db
    .select({
      organizationId: lead.organizationId,
      callerPhone: lead.callerPhone,
    })
    .from(lead)
    .where(eq(lead.id, leadId))
  if (!row) return
  const route = await alertRoute(row.organizationId)
  if (!route) return
  await twilioService.sendSms(
    route.from,
    route.to,
    smsFr.newVoicemail(row.callerPhone, leadUrl(leadId)),
  )
}

// Closes conversations with no message for 10 minutes and sends their
// (partial) summary.
export async function closeQuietLeads(now = new Date()): Promise<number> {
  const closed = await db
    .update(lead)
    .set({ intakeStatus: 'abandoned', completedAt: now })
    .where(
      and(
        eq(lead.intakeStatus, 'in_progress'),
        lt(lead.lastMessageAt, new Date(now.getTime() - QUIET_AFTER_MS)),
      ),
    )
    .returning({ id: lead.id })
  for (const { id } of closed) {
    await sendLeadSummary(id).catch((err: unknown) => {
      console.error('Lead summary failed', id, err)
    })
  }
  return closed.length
}

// In-process timer (started from index.ts, never in tests). Moves to a job
// queue before launch — see docs/reminders/README.md.
export function startQuietLeadSweep(): NodeJS.Timeout {
  const timer = setInterval(() => {
    closeQuietLeads().catch((err: unknown) => {
      console.error('Quiet lead sweep failed', err)
    })
  }, SWEEP_EVERY_MS)
  timer.unref()
  return timer
}
