import { and, asc, desc, eq, ilike, like, or, sql } from 'drizzle-orm'
import type { SQL } from 'drizzle-orm'
import type {
  CreateLeadInput,
  LeadListItem,
  LeadResponse,
  LeadStatus,
  LeadSummaryResponse,
  UpdateLeadInput,
} from '../contracts/lead.js'
import { db } from '../db/index.js'
import {
  businessService,
  lead,
  leadMessage,
  organization,
  phoneCall,
} from '../db/schema.js'
import { HttpError } from '../lib/http-error.js'
import type { LeadCursor } from '../lib/lead-cursor.js'
import { encodeLeadCursor } from '../lib/lead-cursor.js'
import { toCanadianE164 } from '../lib/phone.js'
import { parseLeadSearch } from '../lib/lead-search.js'
import { localDateTime } from '../lib/time.js'
import { callbackColumns, isUrgent } from './detail-checks.js'
import * as twilioService from './twilio.service.js'

type Executor = Pick<typeof db, 'select'>

async function orgTimezone(executor: Executor, orgId: string) {
  const [org] = await executor
    .select({ timezone: organization.timezone })
    .from(organization)
    .where(eq(organization.id, orgId))
  if (!org) throw new HttpError(404, 'No organization')
  return org.timezone
}

// The client sends a service id: it must be one of this business's.
async function requireOwnService(
  executor: Executor,
  orgId: string,
  serviceId: string | null | undefined,
) {
  if (!serviceId) return
  const [row] = await executor
    .select({ id: businessService.id })
    .from(businessService)
    .where(
      and(
        eq(businessService.id, serviceId),
        eq(businessService.organizationId, orgId),
      ),
    )
  if (!row) throw new HttpError(400, 'Unknown service')
}

// The owner's local window → instants + the label written by code.
function callbackFromInput(
  input: {
    callbackFrom: string | null
    callbackUntil: string | null
    callbackTime: string | null
  },
  timezone: string,
) {
  return callbackColumns(
    {
      callbackFrom: input.callbackFrom,
      callbackUntil: input.callbackUntil,
      callbackNote: input.callbackTime,
    },
    timezone,
    localDateTime(timezone),
  )
}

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
  const [found] = await db
    .select({
      row: lead,
      timezone: organization.timezone,
      serviceName: businessService.name,
    })
    .from(lead)
    .innerJoin(organization, eq(organization.id, lead.organizationId))
    .leftJoin(businessService, eq(businessService.id, lead.serviceId))
    .where(and(eq(lead.id, leadId), eq(lead.organizationId, orgId)))
  if (!found) throw new HttpError(404, 'Lead not found')
  const { row, timezone } = found
  // Callbacks go out in the business's time zone, never in UTC.
  const local = (date: Date | null) =>
    date ? localDateTime(timezone, date) : null
  const messages = await db
    .select()
    .from(leadMessage)
    .where(eq(leadMessage.leadId, row.id))
    .orderBy(asc(leadMessage.createdAt))
  return {
    id: row.id,
    source: row.source,
    callerPhone: row.callerPhone,
    callerName: row.callerName,
    address: row.address,
    jobDescription: row.jobDescription,
    callbackTime: row.callbackTime,
    callbackFrom: local(row.callbackFrom),
    callbackUntil: local(row.callbackUntil),
    urgent: row.urgent,
    urgency: row.urgency,
    serviceId: row.serviceId,
    serviceName: found.serviceName,
    openQuestions: row.openQuestions,
    fitIssue: row.fitIssue,
    flags: row.flags,
    safetyFlag: row.safetyFlag,
    intakeStatus: row.intakeStatus,
    status: row.status,
    hasVoicemail: row.voicemailRecordingSid !== null,
    voicemailDurationSeconds: row.voicemailDurationSeconds,
    voicemailTranscript: row.voicemailTranscript,
    voicemailTranscriptClean: row.voicemailTranscriptClean,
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

export type LeadListOptions = {
  status?: LeadStatus
  q?: string
  cursor: LeadCursor | null
  limit: number
}

// Newest first. Keyset pagination on (created_at, id): the cursor keeps
// Postgres' microseconds, which a JS Date would cut to milliseconds and make
// the last row of a page come back on the next one.
export async function listLeadsForOrg(
  orgId: string,
  options: LeadListOptions,
): Promise<{ leads: LeadListItem[]; nextCursor: string | null }> {
  const filters = [eq(lead.organizationId, orgId)]
  if (options.status) filters.push(eq(lead.status, options.status))
  if (options.q) {
    const search = parseLeadSearch(options.q)
    const name = ilike(lead.callerName, search.namePattern)
    const match = search.phonePattern
      ? or(name, like(lead.callerPhone, search.phonePattern))
      : name
    if (match) filters.push(match)
  }
  if (options.cursor) {
    filters.push(
      sql`(${lead.createdAt}, ${lead.id}) < (${options.cursor.createdAt}::timestamptz, ${options.cursor.id})`,
    )
  }

  const rows = await db
    .select({
      id: lead.id,
      source: lead.source,
      callerPhone: lead.callerPhone,
      callerName: lead.callerName,
      address: lead.address,
      jobDescription: lead.jobDescription,
      callbackTime: lead.callbackTime,
      urgent: lead.urgent,
      urgency: lead.urgency,
      fitIssue: lead.fitIssue,
      flags: lead.flags,
      safetyFlag: lead.safetyFlag,
      intakeStatus: lead.intakeStatus,
      status: lead.status,
      voicemailRecordingSid: lead.voicemailRecordingSid,
      createdAt: lead.createdAt,
      cursorCreatedAt: sql<string>`to_char(${lead.createdAt} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
    })
    .from(lead)
    .where(and(...filters))
    .orderBy(desc(lead.createdAt), desc(lead.id))
    .limit(options.limit + 1)

  const page = rows.slice(0, options.limit)
  const last = page.at(-1)
  return {
    leads: page.map((row) => ({
      id: row.id,
      source: row.source,
      callerPhone: row.callerPhone,
      callerName: row.callerName,
      address: row.address,
      jobDescription: row.jobDescription,
      callbackTime: row.callbackTime,
      urgent: row.urgent,
      urgency: row.urgency,
      fitIssue: row.fitIssue,
      flags: row.flags,
      safetyFlag: row.safetyFlag,
      intakeStatus: row.intakeStatus,
      status: row.status,
      hasVoicemail: row.voicemailRecordingSid !== null,
      createdAt: row.createdAt.toISOString(),
    })),
    nextCursor:
      rows.length > options.limit && last
        ? encodeLeadCursor({ createdAt: last.cursorCreatedAt, id: last.id })
        : null,
  }
}

// One query. The month starts on the 1st at midnight in the organization's
// timezone (until billing periods exist).
export async function getLeadSummary(
  orgId: string,
): Promise<LeadSummaryResponse> {
  const count = (condition: SQL) =>
    sql<number>`count(${lead.id}) filter (where ${condition})`.mapWith(Number)
  const thisMonth = sql`${lead.createdAt} >= date_trunc('month', now() at time zone ${organization.timezone}) at time zone ${organization.timezone}`
  const [row] = await db
    .select({
      // An abusive conversation doesn't use one of his monthly leads.
      monthCount: count(
        sql`${thisMonth} and not ('abusive' = any(${lead.flags}))`,
      ),
      missedCallsMonth: count(sql`${thisMonth} and ${lead.source} = 'phone'`),
      new: count(sql`${lead.status} = 'new'`),
      contacted: count(sql`${lead.status} = 'contacted'`),
      won: count(sql`${lead.status} = 'won'`),
      lost: count(sql`${lead.status} = 'lost'`),
    })
    .from(organization)
    .leftJoin(lead, eq(lead.organizationId, organization.id))
    .where(eq(organization.id, orgId))
    .groupBy(organization.id)
  if (!row) throw new HttpError(404, 'No organization')
  return {
    monthCount: row.monthCount,
    missedCallsMonth: row.missedCallsMonth,
    byStatus: {
      new: row.new,
      contacted: row.contacted,
      won: row.won,
      lost: row.lost,
    },
  }
}

function requireCanadianNumber(phone: string): string {
  const e164 = toCanadianE164(phone)
  if (!e164) throw new HttpError(400, 'Enter a Canadian phone number')
  return e164
}

// A lead the handyman adds himself. `completed`, so no timer ever texts the
// customer; « contacted », because he already talked to them.
export async function insertManualLead(
  executor: Pick<typeof db, 'insert' | 'select'>,
  org: { id: string; timezone: string },
  input: CreateLeadInput,
) {
  await requireOwnService(executor, org.id, input.serviceId)
  const { callbackFrom, callbackUntil, callbackTime, ...fields } = input
  const [created] = await executor
    .insert(lead)
    .values({
      ...fields,
      ...callbackFromInput(
        { callbackFrom, callbackUntil, callbackTime },
        org.timezone,
      ),
      urgent: isUrgent(input.urgency),
      callerPhone: requireCanadianNumber(input.callerPhone),
      organizationId: org.id,
      source: 'manual',
      status: 'contacted',
      intakeStatus: 'completed',
      completedAt: new Date(),
    })
    .returning()
  if (!created) throw new Error('Lead insert returned nothing')
  return created
}

export async function createLeadForOrg(
  orgId: string,
  input: CreateLeadInput,
): Promise<LeadResponse> {
  const timezone = await orgTimezone(db, orgId)
  const created = await insertManualLead(db, { id: orgId, timezone }, input)
  return getLeadForOrg(orgId, created.id)
}

export async function updateLeadForOrg(
  orgId: string,
  leadId: string,
  input: UpdateLeadInput,
): Promise<LeadResponse> {
  const callerPhone =
    input.callerPhone === undefined
      ? undefined
      : requireCanadianNumber(input.callerPhone)
  await db.transaction(async (tx) => {
    // Waits for an AI turn in progress, so his values are saved last.
    const [current] = await tx
      .select({
        callerPhone: lead.callerPhone,
        intakeStatus: lead.intakeStatus,
      })
      .from(lead)
      .where(and(eq(lead.id, leadId), eq(lead.organizationId, orgId)))
      .for('update')
    if (!current) throw new HttpError(404, 'Lead not found')
    // The assistant would text its next question to the new number.
    if (
      callerPhone !== undefined &&
      callerPhone !== current.callerPhone &&
      current.intakeStatus === 'in_progress'
    ) {
      throw new HttpError(409, 'Conversation in progress')
    }
    const { callbackFrom, callbackUntil, callbackTime, urgency, ...fields } =
      input
    await requireOwnService(tx, orgId, input.serviceId)
    // The three callback fields come together (contract).
    const callback =
      callbackTime === undefined
        ? {}
        : callbackFromInput(
            {
              callbackFrom: callbackFrom ?? null,
              callbackUntil: callbackUntil ?? null,
              callbackTime,
            },
            await orgTimezone(tx, orgId),
          )
    await tx
      .update(lead)
      .set({
        ...fields,
        ...callback,
        ...(urgency === undefined
          ? {}
          : { urgency, urgent: isUrgent(urgency) }),
        callerPhone,
      })
      .where(eq(lead.id, leadId))
  })
  return getLeadForOrg(orgId, leadId)
}

// Permanent: the voicemail is deleted at Twilio first, so a failure there
// keeps the lead (the user can retry) instead of leaving an orphan recording.
// Messages go with the row (cascade).
export async function deleteLead(orgId: string, leadId: string): Promise<void> {
  const row = await findLead(orgId, leadId)
  if (row.voicemailRecordingSid) {
    await deleteRecordingIfExists(row.voicemailRecordingSid)
  }
  await db.transaction(async (tx) => {
    await tx.delete(phoneCall).where(eq(phoneCall.leadId, row.id))
    await tx
      .delete(lead)
      .where(and(eq(lead.id, leadId), eq(lead.organizationId, orgId)))
  })
}

// A recording already gone at Twilio (404) must not block the delete forever.
async function deleteRecordingIfExists(sid: string): Promise<void> {
  try {
    await twilioService.deleteRecording(sid)
  } catch (error) {
    const status =
      typeof error === 'object' && error !== null && 'status' in error
        ? error.status
        : undefined
    if (status !== 404) throw error
  }
}
