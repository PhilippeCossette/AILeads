// An answered call becomes a lead, without any text: from its recording when
// the caller accepted it, otherwise with only the phone number.
import { and, eq, isNull } from 'drizzle-orm'
import type { RecordingWebhook } from '../contracts/twilio-webhook.js'
import { db } from '../db/index.js'
import { lead, organization, phoneCall } from '../db/schema.js'
import { runInBackground } from '../lib/background.js'
import { mentionsDanger } from '../lib/safety.js'
import { localTime } from '../lib/time.js'
import { analyzeTranscript } from './call-analysis.service.js'
import type { CallAnalysis } from './call-analysis.service.js'
import { findRecentLead } from './recent-lead.js'
import { transcribeRecording } from './transcription.service.js'
import * as twilioService from './twilio.service.js'
import { mergeAnalysis } from './voicemail-rules.js'

type Call = typeof phoneCall.$inferSelect

export async function handleCallRecording(
  callId: string,
  rec: RecordingWebhook,
): Promise<void> {
  if (rec.RecordingStatus !== 'completed') return
  // Claims the recording: a Twilio retry finds it already saved.
  const [call] = await db
    .update(phoneCall)
    .set({
      recordingSid: rec.RecordingSid,
      recordingDurationSeconds: rec.RecordingDuration,
    })
    .where(and(eq(phoneCall.id, callId), isNull(phoneCall.recordingSid)))
    .returning()
  if (!call) return
  // His carrier's voicemail picked up, or a hidden number we can't make a
  // lead for: nobody could ever open this recording, so don't keep it.
  if (call.outcome === 'missed' || !call.callerPhone) {
    await discardRecording(call.id, rec.RecordingSid)
    return
  }
  runInBackground('answered call analysis', () =>
    analyzeAnsweredCall(call, rec.RecordingSid),
  )
}

async function discardRecording(callId: string, sid: string): Promise<void> {
  await twilioService.deleteRecording(sid)
  await db
    .update(phoneCall)
    .set({ recordingSid: null, recordingDurationSeconds: null })
    .where(eq(phoneCall.id, callId))
}

export async function analyzeAnsweredCall(
  call: Call,
  recordingSid: string,
): Promise<void> {
  const [org] = await db
    .select({ timezone: organization.timezone })
    .from(organization)
    .where(eq(organization.id, call.organizationId))
  if (!org) return
  const transcript = await transcribeRecording(recordingSid, { stereo: true })
  const analysis = transcript
    ? await analyzeTranscript(
        'conversation',
        transcript,
        localTime(org.timezone, call.createdAt),
      )
    : null
  if (analysis?.clearlyNotCustomer) {
    await discardRecording(call.id, recordingSid)
    return
  }
  if (transcript) {
    await db
      .update(phoneCall)
      .set({ transcript })
      .where(eq(phoneCall.id, call.id))
  }
  await saveAnsweredCallLead(
    call,
    analysis,
    transcript !== null && mentionsDanger(transcript),
  )
}

// Creates the lead, or completes the caller's lead of the last 24 hours. Safe
// to run twice for the same call. Closing the intake also cancels any text.
export async function saveAnsweredCallLead(
  call: Call,
  analysis: CallAnalysis | null,
  danger = false,
): Promise<void> {
  const { callerPhone } = call
  if (!callerPhone) return
  const recent = await findRecentLead(call.organizationId, callerPhone)
  await db.transaction(async (tx) => {
    let leadId = recent?.id
    if (!leadId) {
      const [created] = await tx
        .insert(lead)
        .values({
          organizationId: call.organizationId,
          callerPhone,
          callSid: call.callSid,
        })
        .onConflictDoNothing({ target: lead.callSid })
        .returning({ id: lead.id })
      leadId = created?.id
    }
    if (!leadId) return // another webhook of this call just created it
    const [current] = await tx
      .select()
      .from(lead)
      .where(eq(lead.id, leadId))
      .for('update')
    if (!current) return
    await tx
      .update(lead)
      .set({
        ...mergeAnalysis(current, analysis, danger),
        // They just talked. Won and lost leads keep their status.
        status: current.status === 'new' ? 'contacted' : current.status,
        intakeStatus: 'completed',
        completedAt: current.completedAt ?? new Date(),
        firstSmsDueAt: null,
      })
      .where(eq(lead.id, leadId))
    await tx.update(phoneCall).set({ leadId }).where(eq(phoneCall.id, call.id))
  })
}
