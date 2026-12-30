// The voicemail greeting in the handyman's own voice. We call his verified cell,
// he records it, and callers hear it instead of the built-in voice.
import { randomUUID } from 'node:crypto'
import { eq } from 'drizzle-orm'
import type { PhoneNumberResponse } from '../contracts/phone-number.js'
import type {
  GreetingCallWebhook,
  RecordingWebhook,
} from '../contracts/twilio-webhook.js'
import { db } from '../db/index.js'
import { organization, phoneNumber } from '../db/schema.js'
import { HttpError } from '../lib/http-error.js'
import { getPhoneNumberSettings } from './phone-number.service.js'
import * as twilioService from './twilio.service.js'
import { greetingRecordTwiml, hangupTwiml } from './voice.service.js'

const MIN_GREETING_SECONDS = 2
const CALL_COOLDOWN_MS = 60_000
// Per server instance, like the other rate limits (docs/reminders/README.md).
const lastCallAt = new Map<string, number>()

export async function callToRecordGreeting(orgId: string): Promise<void> {
  const [row] = await db
    .select({
      cell: organization.alertPhone,
      verifiedAt: organization.alertPhoneVerifiedAt,
      number: phoneNumber.e164,
    })
    .from(organization)
    .innerJoin(phoneNumber, eq(phoneNumber.organizationId, organization.id))
    .where(eq(organization.id, orgId))
  if (!row?.cell || !row.verifiedAt) {
    throw new HttpError(409, 'Verify your cell phone first')
  }
  const now = Date.now()
  if (now - (lastCallAt.get(orgId) ?? 0) < CALL_COOLDOWN_MS) {
    throw new HttpError(429, 'Wait a minute before the next call')
  }
  lastCallAt.set(orgId, now)
  await twilioService.startCall(row.number, row.cell, 'greeting/start')
}

// He pressed a key after the introduction.
export async function handleGreetingKey(
  call: GreetingCallWebhook,
): Promise<string> {
  if (call.Digits !== '1') return hangupTwiml()
  const [row] = await db
    .select({ organizationId: phoneNumber.organizationId })
    .from(phoneNumber)
    .where(eq(phoneNumber.e164, call.From))
  return row ? greetingRecordTwiml(row.organizationId) : hangupTwiml()
}

export async function saveGreetingRecording(
  orgId: string,
  rec: RecordingWebhook,
): Promise<void> {
  if (rec.RecordingStatus !== 'completed') return
  const [row] = await db
    .select({ sid: organization.greetingRecordingSid })
    .from(organization)
    .where(eq(organization.id, orgId))
  if (row?.sid === rec.RecordingSid) return // Twilio retried this webhook
  if (!row || rec.RecordingDuration < MIN_GREETING_SECONDS) {
    await twilioService.deleteRecording(rec.RecordingSid)
    return
  }
  await db
    .update(organization)
    .set({
      greetingRecordingSid: rec.RecordingSid,
      greetingAudioId: randomUUID(),
    })
    .where(eq(organization.id, orgId))
  if (row.sid) await twilioService.deleteRecording(row.sid)
}

export async function deleteGreetingRecording(
  orgId: string,
): Promise<PhoneNumberResponse> {
  const [row] = await db
    .select({ sid: organization.greetingRecordingSid })
    .from(organization)
    .where(eq(organization.id, orgId))
  if (row?.sid) {
    await db
      .update(organization)
      .set({ greetingRecordingSid: null, greetingAudioId: null })
      .where(eq(organization.id, orgId))
    await twilioService.deleteRecording(row.sid)
  }
  return getPhoneNumberSettings(orgId)
}

export async function getGreetingSid(orgId: string): Promise<string> {
  const [row] = await db
    .select({ sid: organization.greetingRecordingSid })
    .from(organization)
    .where(eq(organization.id, orgId))
  if (!row?.sid) throw new HttpError(404, 'No recorded greeting')
  return row.sid
}

export async function getGreetingSidByAudioId(
  audioId: string,
): Promise<string> {
  const [row] = await db
    .select({ sid: organization.greetingRecordingSid })
    .from(organization)
    .where(eq(organization.greetingAudioId, audioId))
  if (!row?.sid) throw new HttpError(404, 'No recorded greeting')
  return row.sid
}
