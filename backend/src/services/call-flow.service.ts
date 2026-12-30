// A call to the organization's number: recording notice → the handyman's cell
// rings → if he doesn't answer, voicemail and a lead. Called by the Twilio
// webhooks; the rules are in call-rules.ts.
import { and, eq, gt, isNotNull, isNull, or } from 'drizzle-orm'
import type {
  AnsweredByWebhook,
  CallStatusWebhook,
  ConsentWebhook,
  DialResultWebhook,
  VoiceWebhook,
} from '../contracts/twilio-webhook.js'
import { db } from '../db/index.js'
import { lead, organization, phoneCall, phoneNumber } from '../db/schema.js'
import { smsFr } from '../lib/i18n/sms.fr.js'
import { isTextableNumber } from '../lib/phone.js'
import {
  consentFromDigits,
  isCallEnded,
  isLoopedCall,
  isMachine,
  missedStep,
} from './call-rules.js'
import { saveAnsweredCallLead } from './answered-call.service.js'
import { findRecentLead } from './recent-lead.js'
import * as twilioService from './twilio.service.js'
import {
  hangupTwiml,
  recordingNoticeTwiml,
  rejectTwiml,
  ringTwiml,
  sayAndHangupTwiml,
  voicemailTwiml,
} from './voice.service.js'

const LOOP_WINDOW_MS = 2 * 60_000
// Safety net if Twilio never tells us that the call ended.
const FIRST_SMS_FALLBACK_MS = 5 * 60_000
const FIRST_SMS_AFTER_CALL_MS = 30_000

type Call = typeof phoneCall.$inferSelect
type Org = {
  id: string
  name: string
  voicemailGreeting: string | null
  cell: string | null // null until verified
}

const orgFields = {
  id: organization.id,
  name: organization.name,
  voicemailGreeting: organization.voicemailGreeting,
  alertPhone: organization.alertPhone,
  alertPhoneVerifiedAt: organization.alertPhoneVerifiedAt,
}

function toOrg(row: {
  id: string
  name: string
  voicemailGreeting: string | null
  alertPhone: string | null
  alertPhoneVerifiedAt: Date | null
}): Org {
  return {
    id: row.id,
    name: row.name,
    voicemailGreeting: row.voicemailGreeting,
    cell: row.alertPhoneVerifiedAt ? row.alertPhone : null,
  }
}

async function findCall(
  callSid: string,
): Promise<{ call: Call; org: Org } | null> {
  const [row] = await db
    .select({ call: phoneCall, org: orgFields })
    .from(phoneCall)
    .innerJoin(organization, eq(organization.id, phoneCall.organizationId))
    .where(eq(phoneCall.callSid, callSid))
  return row ? { call: row.call, org: toOrg(row.org) } : null
}

// --- 1. The call comes in ---------------------------------------------------

export async function handleIncomingCall(
  incoming: VoiceWebhook,
): Promise<string> {
  const [row] = await db
    .select(orgFields)
    .from(phoneNumber)
    .innerJoin(organization, eq(organization.id, phoneNumber.organizationId))
    .where(eq(phoneNumber.e164, incoming.To))
  if (!row) return hangupTwiml()
  const org = toOrg(row)
  const callerPhone = isTextableNumber(incoming.From) ? incoming.From : null

  const [ringing] = await db
    .select({ callSid: phoneCall.callSid })
    .from(phoneCall)
    .where(
      and(
        eq(phoneCall.organizationId, org.id),
        callerPhone
          ? eq(phoneCall.callerPhone, callerPhone)
          : isNull(phoneCall.callerPhone),
        eq(phoneCall.outcome, 'ringing'),
        gt(phoneCall.createdAt, new Date(Date.now() - LOOP_WINDOW_MS)),
      ),
    )
    .limit(1)
  const looped = isLoopedCall({
    // The same call again is only Twilio retrying the webhook.
    alreadyRinging:
      ringing !== undefined && ringing.callSid !== incoming.CallSid,
    forwardedFrom: incoming.ForwardedFrom,
    cell: org.cell,
  })
  if (looped) return rejectTwiml()

  // Don't ring his cell if it already rang (the customer dialed it and it
  // forwarded here), or if he is calling from it to hear his greeting.
  const alreadyMissed =
    org.cell !== null &&
    (incoming.ForwardedFrom === org.cell || callerPhone === org.cell)
  await db
    .insert(phoneCall)
    .values({
      organizationId: org.id,
      callSid: incoming.CallSid,
      callerPhone,
      outcome: alreadyMissed ? 'missed' : null,
    })
    .onConflictDoNothing({ target: phoneCall.callSid })
  return recordingNoticeTwiml()
}

// --- 2. The caller accepts or refuses the recording ---------------------------

export async function handleConsent(answer: ConsentWebhook): Promise<string> {
  const found = await findCall(answer.CallSid)
  if (!found) return hangupTwiml()
  const { org } = found
  const call = {
    ...found.call,
    recordingConsent: consentFromDigits(answer.Digits),
  }
  const ring = call.outcome !== 'missed' && org.cell !== null
  await db
    .update(phoneCall)
    .set({
      recordingConsent: call.recordingConsent,
      outcome: ring ? 'ringing' : 'missed',
    })
    .where(eq(phoneCall.id, call.id))
  if (!ring || !org.cell) return answerMissedCall(call, org)
  return ringTwiml({
    id: call.id,
    callerPhone: call.callerPhone,
    cell: org.cell,
    record: call.recordingConsent === 'accepted',
  })
}

// --- 3. Someone, or a voicemail, picked up his cell -----------------------------

export async function handleAnsweredBy(
  callId: string,
  result: AnsweredByWebhook,
): Promise<void> {
  if (!isMachine(result.AnsweredBy)) return
  // Only while it rings: a result that comes after the call ended changes nothing.
  const [missed] = await db
    .update(phoneCall)
    .set({ outcome: 'missed' })
    .where(and(eq(phoneCall.id, callId), eq(phoneCall.outcome, 'ringing')))
    .returning({ id: phoneCall.id })
  // Ending his leg makes Twilio call voice/dial-result for the caller.
  if (missed) await twilioService.hangUpCall(result.CallSid)
}

// --- 4. The leg to his cell is over ---------------------------------------------

export async function handleDialResult(
  result: DialResultWebhook,
): Promise<string> {
  const found = await findCall(result.CallSid)
  if (!found) return hangupTwiml()
  const { call, org } = found
  // 'completed' is also what we get after hanging up on a voicemail, which
  // already set the outcome to missed.
  const outcome =
    call.outcome === 'ringing'
      ? result.DialCallStatus === 'completed'
        ? 'answered'
        : 'missed'
      : call.outcome
  if (call.outcome === 'ringing') {
    await db
      .update(phoneCall)
      .set({ outcome })
      .where(and(eq(phoneCall.id, call.id), eq(phoneCall.outcome, 'ringing')))
  }
  if (outcome === 'answered') {
    await leadWithoutRecording(call)
    return hangupTwiml()
  }
  return answerMissedCall(call, org)
}

// A recorded call gets its lead once analysed (answered-call.service.ts). A
// refused one has nothing to wait for.
async function leadWithoutRecording(call: Call): Promise<void> {
  if (call.recordingConsent === 'accepted') return
  await saveAnsweredCallLead(call, null)
}

async function answerMissedCall(call: Call, org: Org): Promise<string> {
  await ensureLead(call)
  const business = { businessName: org.name }
  switch (missedStep(call)) {
    case 'hidden-number':
      return sayAndHangupTwiml(smsFr.missedHiddenNumber(business))
    case 'no-voicemail':
      return sayAndHangupTwiml(smsFr.missedWithoutVoicemail(business))
    case 'voicemail':
      return voicemailTwiml(org)
  }
}

// Creates the lead of a missed call, or attaches the call to the caller's
// conversation in progress. Safe to run twice for the same call.
async function ensureLead(call: Call): Promise<void> {
  if (call.leadId || !call.callerPhone) return
  const recent = await findRecentLead(call.organizationId, call.callerPhone)
  let leadId: string | undefined
  if (recent?.intakeStatus === 'in_progress') {
    // Calling again during the conversation: same lead, no second first SMS.
    await db
      .update(lead)
      .set({ callSid: call.callSid, lastMessageAt: new Date() })
      .where(eq(lead.id, recent.id))
    leadId = recent.id
  } else {
    const [created] = await db
      .insert(lead)
      .values({
        organizationId: call.organizationId,
        callerPhone: call.callerPhone,
        callSid: call.callSid,
        firstSmsDueAt: new Date(Date.now() + FIRST_SMS_FALLBACK_MS),
      })
      .onConflictDoNothing({ target: lead.callSid })
      .returning({ id: lead.id })
    leadId = created?.id
  }
  if (!leadId) return // another webhook of this call just created it
  await db.update(phoneCall).set({ leadId }).where(eq(phoneCall.id, call.id))
}

// --- 5. The caller hung up --------------------------------------------------------

export async function handleCallStatus(
  status: CallStatusWebhook,
): Promise<void> {
  if (!isCallEnded(status.CallStatus)) return
  const found = await findCall(status.CallSid)
  if (!found) return
  const { call } = found

  // Hung up during the notice or while it rang. When a conversation ends, this
  // can arrive before voice/dial-result, so ask Twilio whether he answered.
  if (call.outcome === null || call.outcome === 'ringing') {
    const answered =
      call.outcome === 'ringing' &&
      (await twilioService.wasDialedLegAnswered(call.callSid))
    const [updated] = await db
      .update(phoneCall)
      .set({ outcome: answered ? 'answered' : 'missed' })
      .where(
        and(
          eq(phoneCall.id, call.id),
          or(isNull(phoneCall.outcome), eq(phoneCall.outcome, 'ringing')),
        ),
      )
      .returning({ outcome: phoneCall.outcome })
    if (updated?.outcome === 'answered') {
      await leadWithoutRecording(call)
      return
    }
  }
  if (call.outcome === 'answered') return
  // Re-read: voice/dial-result may have decided in the meantime.
  const latest = await findCall(status.CallSid)
  if (latest?.call.outcome !== 'missed') return
  await ensureLead(latest.call)
  await db
    .update(lead)
    .set({ firstSmsDueAt: new Date(Date.now() + FIRST_SMS_AFTER_CALL_MS) })
    .where(and(eq(lead.callSid, call.callSid), isNotNull(lead.firstSmsDueAt)))
}
