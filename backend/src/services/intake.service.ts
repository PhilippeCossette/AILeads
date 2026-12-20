// Missed call → voicemail + first SMS → AI conversation → lead closed →
// summary to the handyman. Called by the Twilio webhooks.
import { and, asc, desc, eq, gt } from 'drizzle-orm'
import type {
  RecordingWebhook,
  SmsWebhook,
  VoiceWebhook,
} from '../contracts/twilio-webhook.js'
import { db } from '../db/index.js'
import {
  businessHours,
  lead,
  leadMessage,
  organization,
  phoneNumber,
} from '../db/schema.js'
import { runInBackground } from '../lib/background.js'
import { smsFr } from '../lib/i18n/sms.fr.js'
import { isOptOutMessage } from '../lib/opt-out.js'
import { isTextableNumber } from '../lib/phone.js'
import { mentionsDanger } from '../lib/safety.js'
import { toHHMM } from '../lib/time.js'
import { runIntakeTurn } from './intake-ai.service.js'
import { planTurn } from './intake-turn.js'
import type { ConversationMessage } from './intake-ai.service.js'
import { sendLeadSummary, sendVoicemailNotice } from './lead-summary.service.js'
import { recordOptOut, sendToCaller } from './sms.service.js'
import * as twilioService from './twilio.service.js'
import { hangupTwiml, voicemailTwiml } from './voice.service.js'

const REUSE_LEAD_WITHIN_MS = 24 * 60 * 60_000
const MIN_VOICEMAIL_SECONDS = 2

type Org = {
  id: string
  name: string
  timezone: string
  voicemailGreeting: string | null
  number: string
}

// The organization is always found from the number that was called/texted.
async function findOrgByNumber(to: string): Promise<Org | null> {
  const [row] = await db
    .select({
      id: organization.id,
      name: organization.name,
      timezone: organization.timezone,
      voicemailGreeting: organization.voicemailGreeting,
      number: phoneNumber.e164,
    })
    .from(phoneNumber)
    .innerJoin(organization, eq(organization.id, phoneNumber.organizationId))
    .where(eq(phoneNumber.e164, to))
  return row ?? null
}

// The caller's most recent lead with this organization in the last 24 h.
async function findRecentLead(orgId: string, callerPhone: string) {
  const [row] = await db
    .select()
    .from(lead)
    .where(
      and(
        eq(lead.organizationId, orgId),
        eq(lead.callerPhone, callerPhone),
        gt(lead.createdAt, new Date(Date.now() - REUSE_LEAD_WITHIN_MS)),
      ),
    )
    .orderBy(desc(lead.createdAt))
    .limit(1)
  return row ?? null
}

// --- Missed call -----------------------------------------------------------

// Returns the TwiML to answer with. SMS work happens in the background so the
// caller hears the greeting right away.
export async function handleMissedCall(call: VoiceWebhook): Promise<string> {
  const org = await findOrgByNumber(call.To)
  if (!org) return hangupTwiml()
  const twiml = voicemailTwiml(org)
  if (!isTextableNumber(call.From)) return twiml // blocked caller ID: voicemail only

  // Twilio retried this webhook: the lead already exists.
  const [sameCall] = await db
    .select({ id: lead.id })
    .from(lead)
    .where(eq(lead.callSid, call.CallSid))
  if (sameCall) return twiml

  const recent = await findRecentLead(org.id, call.From)
  if (recent?.intakeStatus === 'in_progress') {
    // Calling again during the conversation: same lead, no second greeting.
    await db
      .update(lead)
      .set({ callSid: call.CallSid, lastMessageAt: new Date() })
      .where(eq(lead.id, recent.id))
    return twiml
  }

  const [created] = await db
    .insert(lead)
    .values({
      organizationId: org.id,
      callerPhone: call.From,
      callSid: call.CallSid,
    })
    .onConflictDoNothing({ target: lead.callSid })
    .returning({ id: lead.id })
  if (created) {
    runInBackground('first SMS', () =>
      sendToCaller({
        orgId: org.id,
        leadId: created.id,
        from: org.number,
        to: call.From,
        body: smsFr.firstMessage({ businessName: org.name }),
      }),
    )
  }
  return twiml
}

// --- Voicemail recording ------------------------------------------------------

export async function handleRecording(rec: RecordingWebhook): Promise<void> {
  if (rec.RecordingStatus !== 'completed') return
  const [row] = await db
    .select({
      id: lead.id,
      previousSid: lead.voicemailRecordingSid,
      summarySentAt: lead.summarySentAt,
    })
    .from(lead)
    .where(eq(lead.callSid, rec.CallSid))
  // Hang-ups and unknown calls: nothing worth keeping.
  if (!row || rec.RecordingDuration < MIN_VOICEMAIL_SECONDS) {
    await twilioService.deleteRecording(rec.RecordingSid)
    return
  }
  await db
    .update(lead)
    .set({
      voicemailRecordingSid: rec.RecordingSid,
      voicemailDurationSeconds: rec.RecordingDuration,
    })
    .where(eq(lead.id, row.id))
  // v1 keeps one voicemail per lead: the latest.
  if (row.previousSid && row.previousSid !== rec.RecordingSid) {
    await twilioService.deleteRecording(row.previousSid)
  }
  if (row.summarySentAt) await sendVoicemailNotice(row.id)
}

// --- Caller SMS -----------------------------------------------------------------

export async function handleInboundSms(sms: SmsWebhook): Promise<void> {
  const org = await findOrgByNumber(sms.To)
  if (!org || !isTextableNumber(sms.From)) return

  // Twilio retried this webhook.
  const [duplicate] = await db
    .select({ id: leadMessage.id })
    .from(leadMessage)
    .where(eq(leadMessage.twilioSid, sms.MessageSid))
  if (duplicate) return

  const recent = await findRecentLead(org.id, sms.From)

  if (isOptOutMessage(sms.Body)) {
    if (recent) await storeInbound(recent.id, sms)
    // Confirm first: after recordOptOut, nothing more can be sent.
    await twilioService.sendSms(
      org.number,
      sms.From,
      smsFr.optOutConfirmation({ businessName: org.name }),
    )
    await recordOptOut(org.id, sms.From)
    if (recent?.intakeStatus === 'in_progress') {
      await closeLead(recent.id, 'abandoned')
    }
    return
  }

  if (recent && recent.intakeStatus !== 'in_progress') {
    await storeInbound(recent.id, sms)
    await replyAlreadyForwarded(org, recent.id, sms.From)
    return
  }

  const leadId = recent ? recent.id : await createTextedInLead(org.id, sms.From)
  await storeInbound(leadId, sms)
  runInBackground('AI turn', () => runAiTurn(leadId))
}

async function storeInbound(leadId: string, sms: SmsWebhook) {
  await db
    .insert(leadMessage)
    .values({
      leadId,
      direction: 'inbound',
      body: sms.Body,
      twilioSid: sms.MessageSid,
    })
    .onConflictDoNothing({ target: leadMessage.twilioSid })
  await db
    .update(lead)
    .set({ lastMessageAt: new Date() })
    .where(eq(lead.id, leadId))
}

async function createTextedInLead(orgId: string, callerPhone: string) {
  const [created] = await db
    .insert(lead)
    .values({ organizationId: orgId, callerPhone })
    .returning({ id: lead.id })
  if (!created) throw new Error('Lead insert returned nothing')
  return created.id
}

// After a lead is closed, the caller gets this once, however many texts follow.
async function replyAlreadyForwarded(org: Org, leadId: string, to: string) {
  const body = smsFr.alreadyForwarded({ businessName: org.name })
  const [alreadySent] = await db
    .select({ id: leadMessage.id })
    .from(leadMessage)
    .where(and(eq(leadMessage.leadId, leadId), eq(leadMessage.body, body)))
  if (alreadySent) return
  await sendToCaller({ orgId: org.id, leadId, from: org.number, to, body })
}

async function closeLead(
  leadId: string,
  status: 'completed' | 'abandoned',
): Promise<void> {
  await db
    .update(lead)
    .set({ intakeStatus: status, completedAt: new Date() })
    .where(and(eq(lead.id, leadId), eq(lead.intakeStatus, 'in_progress')))
  await sendLeadSummary(leadId)
}

// --- AI turn --------------------------------------------------------------------

const DAY_NAMES = ['lun', 'mar', 'mer', 'jeu', 'ven', 'sam', 'dim']

async function describeHours(orgId: string): Promise<string> {
  const rows = await db
    .select()
    .from(businessHours)
    .where(eq(businessHours.organizationId, orgId))
    .orderBy(asc(businessHours.dayOfWeek))
  if (rows.length === 0) return 'non précisées'
  return rows
    .map(
      (h) =>
        `${DAY_NAMES[h.dayOfWeek - 1]} ${toHHMM(h.opensAt)}–${toHHMM(h.closesAt)}`,
    )
    .join(', ')
}

function localTime(timezone: string, now = new Date()): string {
  return new Intl.DateTimeFormat('fr-CA', {
    timeZone: timezone,
    weekday: 'long',
    hour: '2-digit',
    minute: '2-digit',
  }).format(now)
}

// Answers the caller's unanswered text(s). The lead row is locked for the
// whole turn, so two quick texts get one reply that covers both.
export async function runAiTurn(leadId: string): Promise<void> {
  const closedAs = await db.transaction(async (tx) => {
    const [current] = await tx
      .select()
      .from(lead)
      .where(eq(lead.id, leadId))
      .for('update')
    if (current?.intakeStatus !== 'in_progress') return null

    const history: ConversationMessage[] = await tx
      .select({ direction: leadMessage.direction, body: leadMessage.body })
      .from(leadMessage)
      .where(eq(leadMessage.leadId, leadId))
      .orderBy(asc(leadMessage.createdAt))
    const lastOutbound = history.map((m) => m.direction).lastIndexOf('outbound')
    const unanswered = history.slice(lastOutbound + 1)
    if (unanswered.length === 0) return null // another turn already replied

    const [org] = await tx
      .select({
        id: organization.id,
        name: organization.name,
        timezone: organization.timezone,
        number: phoneNumber.e164,
      })
      .from(organization)
      .innerJoin(phoneNumber, eq(phoneNumber.organizationId, organization.id))
      .where(eq(organization.id, current.organizationId))
    if (!org) return null
    const business = { businessName: org.name }
    const textedIn = current.callSid === null && lastOutbound === -1

    const danger = unanswered.some((m) => mentionsDanger(m.body))
    const turn = await runIntakeTurn(
      {
        businessName: org.name,
        localTime: localTime(org.timezone),
        businessHours: await describeHours(org.id),
        firstMessage: textedIn
          ? '(none: the caller texted first)'
          : smsFr.firstMessage(business),
        known: {
          callerName: current.callerName,
          address: current.address,
          jobDescription: current.jobDescription,
          callbackTime: current.callbackTime,
        },
      },
      history,
    )

    const { body, closing, fields } = planTurn({
      businessName: org.name,
      current,
      turn,
      danger,
      textedIn,
    })

    await tx
      .update(lead)
      .set({
        ...fields,
        ...(closing
          ? { intakeStatus: 'completed' as const, completedAt: new Date() }
          : {}),
      })
      .where(eq(lead.id, leadId))
    await sendToCaller(
      {
        orgId: org.id,
        leadId,
        from: org.number,
        to: current.callerPhone,
        body,
      },
      tx,
    )
    return closing ? 'completed' : null
  })
  if (closedAs) await sendLeadSummary(leadId)
}
