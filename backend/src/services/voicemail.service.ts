// A voicemail was left: transcribe it, fill the lead, then text the caller
// only for what is missing.
import { eq } from 'drizzle-orm'
import { db } from '../db/index.js'
import { lead, organization, phoneNumber } from '../db/schema.js'
import { mentionsDanger } from '../lib/safety.js'
import { localTime } from '../lib/time.js'
import { analyzeTranscript } from './call-analysis.service.js'
import { sendLeadSummary } from './lead-summary.service.js'
import { sendToCaller } from './sms.service.js'
import { transcribeRecording } from './transcription.service.js'
import {
  mergeAnalysis,
  missingDetails,
  voicemailReply,
} from './voicemail-rules.js'

export async function processVoicemail(
  leadId: string,
  recordingSid: string,
): Promise<void> {
  const [org] = await db
    .select({
      id: organization.id,
      name: organization.name,
      timezone: organization.timezone,
      number: phoneNumber.e164,
    })
    .from(lead)
    .innerJoin(organization, eq(organization.id, lead.organizationId))
    .innerJoin(phoneNumber, eq(phoneNumber.organizationId, organization.id))
    .where(eq(lead.id, leadId))
  if (!org) return

  const transcript = await transcribeRecording(recordingSid, { stereo: false })
  if (!transcript) return // the standard first SMS goes out on time
  const danger = mentionsDanger(transcript)
  const analysis = await analyzeTranscript(
    'voicemail',
    transcript,
    localTime(org.timezone),
  )

  // The row lock and the due time decide who texts the caller: this, or the
  // first SMS sweep. Never both.
  const outcome = await db.transaction(async (tx) => {
    const [current] = await tx
      .select()
      .from(lead)
      .where(eq(lead.id, leadId))
      .for('update')
    if (!current || current.voicemailRecordingSid !== recordingSid) return null
    const fields = mergeAnalysis(current, analysis, danger)
    const missing = missingDetails(fields)
    const open = current.intakeStatus === 'in_progress'
    const completed = open && missing.length === 0
    await tx
      .update(lead)
      .set({
        ...fields,
        voicemailTranscript: transcript,
        firstSmsDueAt: null,
        ...(completed
          ? { intakeStatus: 'completed' as const, completedAt: new Date() }
          : {}),
      })
      .where(eq(lead.id, leadId))
    return {
      completed,
      to: current.callerPhone,
      reply:
        open && current.firstSmsDueAt !== null
          ? voicemailReply({ businessName: org.name, missing, danger })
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
