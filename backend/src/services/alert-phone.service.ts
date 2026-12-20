// Verifies the handyman's cell phone with a 6-digit SMS code before any lead
// summary is sent to it.
import { createHash, randomInt, timingSafeEqual } from 'node:crypto'
import { eq } from 'drizzle-orm'
import type { PhoneNumberResponse } from '../contracts/phone-number.js'
import { db } from '../db/index.js'
import { organization, phoneVerification } from '../db/schema.js'
import { HttpError } from '../lib/http-error.js'
import { smsFr } from '../lib/i18n/sms.fr.js'
import { toCanadianE164 } from '../lib/phone.js'
import {
  getOrganizationNumber,
  getPhoneNumberSettings,
} from './phone-number.service.js'
import * as twilioService from './twilio.service.js'

const CODE_TTL_MS = 10 * 60_000
const MAX_ATTEMPTS = 5
const MAX_SENDS = 3
const SEND_WINDOW_MS = 15 * 60_000

function hashCode(code: string): string {
  return createHash('sha256').update(code).digest('hex')
}

export async function requestAlertPhoneCode(
  orgId: string,
  phoneInput: string,
): Promise<void> {
  const phone = toCanadianE164(phoneInput)
  if (!phone) throw new HttpError(400, 'Enter a Canadian phone number')

  const from = await getOrganizationNumber(orgId)
  if (!from) throw new HttpError(409, 'Get a phone number first')

  const now = new Date()
  const [existing] = await db
    .select({ sentAt: phoneVerification.sentAt })
    .from(phoneVerification)
    .where(eq(phoneVerification.organizationId, orgId))
  const recentSends = (existing?.sentAt ?? []).filter(
    (sentAt) => now.getTime() - sentAt.getTime() < SEND_WINDOW_MS,
  )
  if (recentSends.length >= MAX_SENDS) {
    throw new HttpError(429, 'Too many codes sent. Try again later.')
  }

  const code = randomInt(0, 1_000_000).toString().padStart(6, '0')
  const verification = {
    phone,
    codeHash: hashCode(code),
    expiresAt: new Date(now.getTime() + CODE_TTL_MS),
    attempts: 0,
    sentAt: [...recentSends, now],
  }
  await db.transaction(async (tx) => {
    // A new number is unverified until its code is entered.
    await tx
      .update(organization)
      .set({ alertPhone: phone, alertPhoneVerifiedAt: null })
      .where(eq(organization.id, orgId))
    await tx
      .insert(phoneVerification)
      .values({ organizationId: orgId, ...verification })
      .onConflictDoUpdate({
        target: phoneVerification.organizationId,
        set: verification,
      })
  })
  await twilioService.sendSms(from, phone, smsFr.verificationCode(code))
}

export async function verifyAlertPhoneCode(
  orgId: string,
  code: string,
): Promise<PhoneNumberResponse> {
  const invalid = new HttpError(400, 'Invalid or expired code')
  const verified = await db.transaction(async (tx) => {
    const [row] = await tx
      .select()
      .from(phoneVerification)
      .where(eq(phoneVerification.organizationId, orgId))
      .for('update')
    if (!row || row.expiresAt.getTime() < Date.now()) return false

    const attempts = row.attempts + 1
    const matches = timingSafeEqual(
      Buffer.from(hashCode(code), 'hex'),
      Buffer.from(row.codeHash, 'hex'),
    )
    if (!matches) {
      // After too many tries the code expires. The row stays so the send
      // history still counts toward the "3 codes per 15 minutes" limit.
      await tx
        .update(phoneVerification)
        .set(
          attempts >= MAX_ATTEMPTS
            ? { attempts, expiresAt: new Date(0) }
            : { attempts },
        )
        .where(eq(phoneVerification.organizationId, orgId))
      return false
    }

    await tx
      .update(organization)
      .set({ alertPhone: row.phone, alertPhoneVerifiedAt: new Date() })
      .where(eq(organization.id, orgId))
    await tx
      .delete(phoneVerification)
      .where(eq(phoneVerification.organizationId, orgId))
    return true
  })
  if (!verified) throw invalid
  return getPhoneNumberSettings(orgId)
}
