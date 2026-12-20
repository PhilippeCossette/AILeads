import { and, asc, eq } from 'drizzle-orm'
import type { LeadResponse } from '../contracts/lead.js'
import { db } from '../db/index.js'
import { lead, leadMessage } from '../db/schema.js'
import { HttpError } from '../lib/http-error.js'

// Always filtered by the logged-in user's organization: another
// organization's lead is a 404, same as one that doesn't exist.
async function findLead(orgId: string, leadId: string) {
  const [row] = await db
    .select()
    .from(lead)
    .where(and(eq(lead.id, leadId), eq(lead.organizationId, orgId)))
  if (!row) throw new HttpError(404, 'Lead not found')
  return row
}

export async function getLeadForOrg(
  orgId: string,
  leadId: string,
): Promise<LeadResponse> {
  const row = await findLead(orgId, leadId)
  const messages = await db
    .select()
    .from(leadMessage)
    .where(eq(leadMessage.leadId, row.id))
    .orderBy(asc(leadMessage.createdAt))
  return {
    id: row.id,
    callerPhone: row.callerPhone,
    callerName: row.callerName,
    address: row.address,
    jobDescription: row.jobDescription,
    callbackTime: row.callbackTime,
    urgent: row.urgent,
    safetyFlag: row.safetyFlag,
    intakeStatus: row.intakeStatus,
    status: row.status,
    hasVoicemail: row.voicemailRecordingSid !== null,
    voicemailDurationSeconds: row.voicemailDurationSeconds,
    createdAt: row.createdAt.toISOString(),
    messages: messages.map((m) => ({
      direction: m.direction,
      body: m.body,
      createdAt: m.createdAt.toISOString(),
    })),
  }
}

export async function getVoicemailSid(
  orgId: string,
  leadId: string,
): Promise<string> {
  const row = await findLead(orgId, leadId)
  if (!row.voicemailRecordingSid) throw new HttpError(404, 'No voicemail')
  return row.voicemailRecordingSid
}
