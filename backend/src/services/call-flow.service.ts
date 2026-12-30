// A missed call, forwarded by the handyman's cell to the organization's number:
// recording notice → voicemail → a lead. Every call here is one he already
// missed, so his cell is never rung. Rules are in call-rules.ts.
import { and, eq, isNotNull } from 'drizzle-orm'
import type {
  CallStatusWebhook,
  ConsentWebhook,
  VoiceWebhook,
} from '../contracts/twilio-webhook.js'
import { db } from '../db/index.js'
import { lead, organization, phoneCall, phoneNumber } from '../db/schema.js'
import { smsFr } from '../lib/i18n/sms.fr.js'
import { isTextableNumber } from '../lib/phone.js'
import { consentFromDigits, isCallEnded, missedStep } from './call-rules.js'
import { findRecentLead } from './recent-lead.js'
import {
  hangupTwiml,
  recordingNoticeTwiml,
  sayAndHangupTwiml,
  voicemailTwiml,
} from './voice.service.js'

// Safety net if Twilio never tells us that the call ended.
const FIRST_SMS_FALLBACK_MS = 5 * 60_000
const FIRST_SMS_AFTER_CALL_MS = 30_000

type Call = typeof phoneCall.$inferSelect
type Org = {
  name: string
  voicemailGreeting: string | null
  greetingAudioId: string | null
}

async function findCall(
  callSid: string,
): Promise<{ call: Call; org: Org } | null> {
  const [row] = await db
    .select({
      call: phoneCall,
      org: {
        name: organization.name,
        voicemailGreeting: organization.voicemailGreeting,
        greetingAudioId: organization.greetingAudioId,
      },
    })
    .from(phoneCall)
    .innerJoin(organization, eq(organization.id, phoneCall.organizationId))
    .where(eq(phoneCall.callSid, callSid))
  return row ?? null
}

// --- 1. The call comes in ---------------------------------------------------

export async function handleIncomingCall(
  incoming: VoiceWebhook,
): Promise<string> {
  // Our own call to his cell (greeting recording), unanswered and forwarded back.
  if (incoming.From === incoming.To) return hangupTwiml()
  const [number] = await db
    .select({ organizationId: phoneNumber.organizationId })
    .from(phoneNumber)
    .where(eq(phoneNumber.e164, incoming.To))
  if (!number) return hangupTwiml()
  await db
    .insert(phoneCall)
    .values({
      organizationId: number.organizationId,
      callSid: incoming.CallSid,
      callerPhone: isTextableNumber(incoming.From) ? incoming.From : null,
      outcome: 'missed',
    })
    .onConflictDoNothing({ target: phoneCall.callSid })
  return recordingNoticeTwiml()
}

// --- 2. The caller accepts or refuses the recording ---------------------------

export async function handleConsent(answer: ConsentWebhook): Promise<string> {
  const found = await findCall(answer.CallSid)
  if (!found) return hangupTwiml()
  const call = {
    ...found.call,
    recordingConsent: consentFromDigits(answer.Digits),
  }
  await db
    .update(phoneCall)
    .set({ recordingConsent: call.recordingConsent })
    .where(eq(phoneCall.id, call.id))
  return answerMissedCall(call, found.org)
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

// --- 3. The caller hung up --------------------------------------------------------

export async function handleCallStatus(
  status: CallStatusWebhook,
): Promise<void> {
  if (!isCallEnded(status.CallStatus)) return
  const found = await findCall(status.CallSid)
  if (!found) return
  await ensureLead(found.call) // hung up during the notice
  await db
    .update(lead)
    .set({ firstSmsDueAt: new Date(Date.now() + FIRST_SMS_AFTER_CALL_MS) })
    .where(and(eq(lead.callSid, status.CallSid), isNotNull(lead.firstSmsDueAt)))
}
