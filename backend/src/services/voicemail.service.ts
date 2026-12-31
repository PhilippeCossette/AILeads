// Twilio transcribes the voicemail while the caller speaks. Once the call is
// over: fill the lead, then text the caller only for what is missing.
import { eq, sql } from 'drizzle-orm'
import type { TranscriptionWebhook } from '../contracts/twilio-webhook.js'
import { db } from '../db/index.js'
import { lead, organization, phoneCall, phoneNumber } from '../db/schema.js'
import { runInBackground } from '../lib/background.js'
import { mentionsDanger } from '../lib/safety.js'
import { localDateTime } from '../lib/time.js'
import { loadBusinessProfile, ownerFirstName } from './business.service.js'
import { analyzeTranscript } from './call-analysis.service.js'
import { sendLeadSummary } from './lead-summary.service.js'
import { handleOwnerMessage, isOwnerCell } from './owner-lead.service.js'
import { sendToCaller } from './sms.service.js'
import { cleanTranscript } from './transcript-cleanup.service.js'
import {
  mergeAnalysis,
  missingDetails,
  transcribedText,
  voicemailReply,
} from './voicemail-rules.js'

// The last sentence can arrive just after the "stopped" event.
const LAST_SENTENCE_WAIT_MS = 2_000

export async function handleTranscription(
  event: TranscriptionWebhook,
): Promise<void> {
  switch (event.TranscriptionEvent) {
    case 'transcription-content': {
      const text = transcribedText(event.TranscriptionData)
      if (!text) return
      await db
        .update(phoneCall)
        .set({
          transcript: sql`concat_ws(' ', ${phoneCall.transcript}, ${text}::text)`,
        })
        .where(eq(phoneCall.callSid, event.CallSid))
      return
    }
    case 'transcription-stopped':
      runInBackground('voicemail analysis', async () => {
        await new Promise((resolve) =>
          setTimeout(resolve, LAST_SENTENCE_WAIT_MS),
        )
        if (await processDictation(event.CallSid)) return
        await processVoicemail(event.CallSid)
      })
      return
    case 'transcription-error':
      // The standard first SMS goes out on time.
      console.error('Voicemail transcription failed', event.CallSid)
      // The handyman is waiting for a confirmation: tell him it failed.
      runInBackground('dictation', () => processDictation(event.CallSid))
  }
}

// A call from the handyman's own cell: what he dictated becomes a lead.
// Returns false for any other call.
export async function processDictation(callSid: string): Promise<boolean> {
  const [row] = await db
    .select({
      id: organization.id,
      timezone: organization.timezone,
      number: phoneNumber.e164,
      alertPhone: organization.alertPhone,
      alertPhoneVerifiedAt: organization.alertPhoneVerifiedAt,
      callerPhone: phoneCall.callerPhone,
      transcript: phoneCall.transcript,
    })
    .from(phoneCall)
    .innerJoin(organization, eq(organization.id, phoneCall.organizationId))
    .innerJoin(phoneNumber, eq(phoneNumber.organizationId, organization.id))
    .where(eq(phoneCall.callSid, callSid))
  if (!row?.callerPhone || !isOwnerCell(row, row.callerPhone)) return false
  await handleOwnerMessage(row, {
    sid: callSid,
    from: row.callerPhone,
    text: row.transcript ?? '',
  })
  return true
}

export async function processVoicemail(callSid: string): Promise<void> {
  const [org] = await db
    .select({
      id: organization.id,
      name: organization.name,
      timezone: organization.timezone,
      number: phoneNumber.e164,
      leadId: phoneCall.leadId,
      transcript: phoneCall.transcript,
    })
    .from(phoneCall)
    .innerJoin(organization, eq(organization.id, phoneCall.organizationId))
    .innerJoin(phoneNumber, eq(phoneNumber.organizationId, organization.id))
    .where(eq(phoneCall.callSid, callSid))
  // Nothing said: the standard first SMS goes out on time.
  if (!org?.leadId || !org.transcript) return
  const { leadId, transcript } = org
  const profile = await loadBusinessProfile(db, org.id)
  const clean = await cleanTranscript(transcript, {
    businessName: org.name,
    ownerFirstName: await ownerFirstName(db, org.id),
    profile,
  })
  // The raw words too: a danger word must never be "corrected" away.
  const danger =
    mentionsDanger(transcript) || (clean !== null && mentionsDanger(clean))
  const analysis = await analyzeTranscript(clean ?? transcript, {
    localNow: localDateTime(org.timezone),
    timezone: org.timezone,
    profile,
  })

  // The row lock and the due time decide who texts the caller: this, or the
  // first SMS sweep. Never both.
  const outcome = await db.transaction(async (tx) => {
    const [current] = await tx
      .select()
      .from(lead)
      .where(eq(lead.id, leadId))
      .for('update')
    if (!current || current.callSid !== callSid) return null
    const fields = mergeAnalysis(current, analysis, danger)
    const missing = missingDetails(fields)
    const open = current.intakeStatus === 'in_progress'
    const completed = open && missing.length === 0
    await tx
      .update(lead)
      .set({
        ...fields,
        voicemailTranscript: transcript,
        voicemailTranscriptClean: clean,
        firstSmsDueAt: null,
        ...(completed
          ? { intakeStatus: 'completed' as const, completedAt: new Date() }
          : {}),
      })
      .where(eq(lead.id, leadId))
    return {
      completed,
      to: current.callerPhone,
      reply: open
        ? voicemailReply({
            businessName: org.name,
            // Already texted (standard first SMS, or a conversation in
            // progress): the conversation asks for what is missing.
            missing: current.firstSmsDueAt === null ? [] : missing,
            // A danger word always gets the 911 warning, whatever was sent.
            danger,
          })
        : null,
    }
  })
  if (!outcome) return
  if (outcome.completed) await sendLeadSummary(leadId)
  if (outcome.reply) {
    await sendToCaller({
      orgId: org.id,
      leadId,
      from: org.number,
      to: outcome.to,
      body: outcome.reply,
    })
  }
}
