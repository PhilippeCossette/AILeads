import { eq } from 'drizzle-orm'
import type {
  PhoneNumberResponse,
  QuebecAreaCode,
} from '../contracts/phone-number.js'
import { db } from '../db/index.js'
import { organization, phoneNumber } from '../db/schema.js'
import { env } from '../lib/env.js'
import { HttpError } from '../lib/http-error.js'
import { smsFr } from '../lib/i18n/sms.fr.js'
import * as twilioService from './twilio.service.js'

export async function getPhoneNumberSettings(
  orgId: string,
): Promise<PhoneNumberResponse> {
  const [row] = await db
    .select({
      name: organization.name,
      alertPhone: organization.alertPhone,
      alertPhoneVerifiedAt: organization.alertPhoneVerifiedAt,
      voicemailGreeting: organization.voicemailGreeting,
      greetingRecordingId: organization.greetingAudioId,
      e164: phoneNumber.e164,
      numberCreatedAt: phoneNumber.createdAt,
    })
    .from(organization)
    .leftJoin(phoneNumber, eq(phoneNumber.organizationId, organization.id))
    .where(eq(organization.id, orgId))
  if (!row) throw new HttpError(404, 'No organization')
  return {
    phoneNumber:
      row.e164 && row.numberCreatedAt
        ? { e164: row.e164, createdAt: row.numberCreatedAt.toISOString() }
        : null,
    alertPhone: row.alertPhone
      ? { e164: row.alertPhone, verified: row.alertPhoneVerifiedAt !== null }
      : null,
    voicemailGreeting: row.voicemailGreeting,
    greetingRecordingId: row.greetingRecordingId,
    defaultVoicemailGreeting: smsFr.defaultVoicemailGreeting({
      businessName: row.name,
    }),
  }
}

export async function getOrganizationNumber(
  orgId: string,
): Promise<string | null> {
  const [row] = await db
    .select({ e164: phoneNumber.e164 })
    .from(phoneNumber)
    .where(eq(phoneNumber.organizationId, orgId))
  return row?.e164 ?? null
}

// Buys a Twilio number for the organization. Dev only until billing exists:
// every number costs real money each month.
export async function provisionPhoneNumber(
  orgId: string,
  areaCode: QuebecAreaCode,
): Promise<PhoneNumberResponse> {
  if (env.NODE_ENV === 'production') {
    throw new HttpError(403, 'Phone numbers are not available yet')
  }
  if (await getOrganizationNumber(orgId)) {
    throw new HttpError(409, 'This organization already has a phone number')
  }
  const bought = await twilioService.buyLocalNumber(areaCode)
  try {
    await db.insert(phoneNumber).values({
      organizationId: orgId,
      e164: bought.e164,
      twilioSid: bought.sid,
    })
  } catch (err) {
    // e.g. a double click bought two numbers: give the extra one back.
    await twilioService.releaseNumber(bought.sid)
    throw err
  }
  return getPhoneNumberSettings(orgId)
}

export async function setVoicemailGreeting(
  orgId: string,
  greeting: string | null,
): Promise<PhoneNumberResponse> {
  await db
    .update(organization)
    .set({ voicemailGreeting: greeting })
    .where(eq(organization.id, orgId))
  return getPhoneNumberSettings(orgId)
}

// Points every number's webhooks at PUBLIC_API_URL. Numbers bought before a
// webhook was added (e.g. the call status one) get it too. Dev runs it at each
// start, because the ngrok URL changes. Returns how many numbers were updated.
export async function syncNumberWebhooks(): Promise<number> {
  const numbers = await db
    .select({ sid: phoneNumber.twilioSid })
    .from(phoneNumber)
  let updated = 0
  for (const { sid } of numbers) {
    try {
      await twilioService.updateNumberWebhooks(sid)
      updated += 1
    } catch (err) {
      // e.g. a number released in the Twilio console: the others still update.
      console.error('Could not update Twilio webhooks', sid, err)
    }
  }
  return updated
}
