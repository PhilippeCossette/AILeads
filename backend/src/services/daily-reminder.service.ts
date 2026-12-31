// The app never sees the calls he answers on his private number. At the end of
// each working day, one text asks him for them; his answer becomes a lead
// (owner-lead.service.ts).
import { and, eq, isNotNull, isNull, ne, notExists, or, sql } from 'drizzle-orm'
import { db } from '../db/index.js'
import { businessHours, lead, organization, phoneNumber } from '../db/schema.js'
import { smsFr } from '../lib/i18n/sms.fr.js'
import { localDateTime, toMinutes } from '../lib/time.js'
import { isOptedOut } from './sms.service.js'
import * as twilioService from './twilio.service.js'

const SWEEP_EVERY_MS = 60_000
// After a restart, or if he changes his hours late: better no text than one
// in the middle of the evening.
const SEND_WITHIN_MINUTES = 60

export function isReminderTime(localNow: string, closesAt: string): boolean {
  const late = toMinutes(localNow.slice(11, 16)) - toMinutes(closesAt)
  return late >= 0 && late < SEND_WITHIN_MINUTES
}

export async function sendDailyReminders(now = new Date()): Promise<number> {
  const local = sql`(${now.toISOString()}::timestamptz at time zone ${organization.timezone})`
  const addedToday = db
    .select({ id: lead.id })
    .from(lead)
    .where(
      and(
        eq(lead.organizationId, organization.id),
        eq(lead.source, 'manual'),
        sql`${lead.createdAt} >= date_trunc('day', ${local}) at time zone ${organization.timezone}`,
      ),
    )
  const open = await db
    .select({
      id: organization.id,
      timezone: organization.timezone,
      cell: organization.alertPhone,
      number: phoneNumber.e164,
      closesAt: businessHours.closesAt,
    })
    .from(organization)
    .innerJoin(phoneNumber, eq(phoneNumber.organizationId, organization.id))
    // No row = closed today.
    .innerJoin(
      businessHours,
      and(
        eq(businessHours.organizationId, organization.id),
        sql`${businessHours.dayOfWeek} = extract(isodow from ${local})`,
      ),
    )
    .where(
      and(
        eq(organization.dailyReminder, true),
        isNotNull(organization.alertPhoneVerifiedAt),
        notExists(addedToday),
      ),
    )

  let sent = 0
  for (const org of open) {
    const localNow = localDateTime(org.timezone, now)
    if (!org.cell || !isReminderTime(localNow, org.closesAt)) continue
    if (await isOptedOut(org.id, org.cell)) continue
    // Claimed before sending: one text a day, even if sending fails.
    const today = localNow.slice(0, 10)
    const [claimed] = await db
      .update(organization)
      .set({ reminderSentOn: today })
      .where(
        and(
          eq(organization.id, org.id),
          or(
            isNull(organization.reminderSentOn),
            ne(organization.reminderSentOn, today),
          ),
        ),
      )
      .returning({ id: organization.id })
    if (!claimed) continue
    try {
      await twilioService.sendSms(org.number, org.cell, smsFr.dailyReminder)
      sent += 1
    } catch (err) {
      console.error('Daily reminder failed', org.id, err)
    }
  }
  return sent
}

// In-process timer (started from index.ts, never in tests). Moves to a job
// queue before launch — see docs/reminders/README.md.
export function startDailyReminderSweep(): NodeJS.Timeout {
  const timer = setInterval(() => {
    sendDailyReminders().catch((err: unknown) => {
      console.error('Daily reminder sweep failed', err)
    })
  }, SWEEP_EVERY_MS)
  timer.unref()
  return timer
}
