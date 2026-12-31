// A missed call, forwarded by the handyman's cell to the organization's number:
// his greeting → voicemail → a lead. Every call here is one he already
// missed, so his cell is never rung. The exception is his own cell calling: he
// dictates a lead (owner-lead.service.ts).
import { and, eq, isNotNull } from 'drizzle-orm'
import type {
  CallStatusWebhook,
  VoiceWebhook,
} from '../contracts/twilio-webhook.js'
import { db } from '../db/index.js'
import { lead, organization, phoneCall, phoneNumber } from '../db/schema.js'
import { smsFr } from '../lib/i18n/sms.fr.js'
import { isTextableNumber } from '../lib/phone.js'
import { loadTranscriptionHints } from './business.service.js'
import { isCallEnded } from './call-rules.js'
import { isOwnerCell } from './owner-lead.service.js'
import { findRecentLead } from './recent-lead.js'
import {
  dictationTwiml,
  hangupTwiml,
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
    .select({
      organizationId: phoneNumber.organizationId,
      name: organization.name,
      alertPhone: organization.alertPhone,
      alertPhoneVerifiedAt: organization.alertPhoneVerifiedAt,
    })
    .from(phoneNumber)
    .innerJoin(organization, eq(organization.id, phoneNumber.organizationId))
    .where(eq(phoneNumber.e164, incoming.To))
  if (!number) return hangupTwiml()
  const fromOwner = isOwnerCell(number, incoming.From)
  await db
    .insert(phoneCall)
    .values({
      organizationId: number.organizationId,
      callSid: incoming.CallSid,
      callerPhone: isTextableNumber(incoming.From) ? incoming.From : null,
    })
    .onConflictDoNothing({ target: phoneCall.callSid }) // Twilio retried
  if (fromOwner) {
    return dictationTwiml(
      await loadTranscriptionHints(db, number.organizationId, number.name),
    )
  }
  const found = await findCall(incoming.CallSid)
  if (!found) return hangupTwiml()
  const { call, org } = found
  // Hidden caller ID: we could not text or call back.
  if (!call.callerPhone) {
    return sayAndHangupTwiml(
      smsFr.missedHiddenNumber({ businessName: org.name }),
    )
  }
  await ensureLead(call)
  return voicemailTwiml(
    org,
    await loadTranscriptionHints(db, number.organizationId, org.name),
  )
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

// --- 2. The caller hung up --------------------------------------------------------

export async function handleCallStatus(
  status: CallStatusWebhook,
): Promise<void> {
  if (!isCallEnded(status.CallStatus)) return
  const found = await findCall(status.CallSid)
  if (!found) return
  await db
    .update(lead)
    .set({ firstSmsDueAt: new Date(Date.now() + FIRST_SMS_AFTER_CALL_MS) })
    .where(and(eq(lead.callSid, status.CallSid), isNotNull(lead.firstSmsDueAt)))
}
