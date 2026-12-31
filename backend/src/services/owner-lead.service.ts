// The handyman texts or calls his own Twilio number from his verified cell:
// what he says becomes a lead, and his next message can complete it.
import { eq } from 'drizzle-orm'
import { db } from '../db/index.js'
import { lead, ownerDraft, phoneCall } from '../db/schema.js'
import { smsFr } from '../lib/i18n/sms.fr.js'
import { localDateTime, localToInstant } from '../lib/time.js'
import { isUrgent } from './detail-checks.js'
import { extractLead } from './lead-draft.service.js'
import type { LeadExtraction } from './lead-draft.service.js'
import { leadUrl, newLeadUrl } from './lead-summary.service.js'
import { insertManualLead } from './lead.service.js'
import * as twilioService from './twilio.service.js'
import { missingDetails } from './voicemail-rules.js'

const DRAFT_TTL_MS = 30 * 60_000

export function isOwnerCell(
  org: { alertPhone: string | null; alertPhoneVerifiedAt: Date | null },
  from: string,
): boolean {
  return org.alertPhoneVerifiedAt !== null && org.alertPhone === from
}

// Only what he said; what he didn't say stays as it is. A callback replaces
// the whole window (label and dates).
function saidDetails(extraction: LeadExtraction, timezone: string) {
  const { callerPhone, callerName, address, jobDescription, urgency } =
    extraction
  const at = (local: string | null) =>
    local ? localToInstant(local, timezone) : null
  const details = {
    callerPhone,
    callerName,
    address,
    jobDescription,
    urgency,
    urgent: isUrgent(urgency) || null,
  }
  const said = Object.fromEntries(
    Object.entries(details).filter(([, value]) => value !== null),
  )
  return extraction.callbackTime === null
    ? said
    : {
        ...said,
        callbackTime: extraction.callbackTime,
        callbackFrom: at(extraction.callbackFrom),
        callbackUntil: at(extraction.callbackUntil),
      }
}

type OwnerMessage = {
  sid: string // Twilio message or call
  from: string
  text: string
}

export async function handleOwnerMessage(
  org: { id: string; timezone: string; number: string },
  message: OwnerMessage,
): Promise<void> {
  const reply = await saveOwnerMessage(org, message)
  if (reply) await twilioService.sendSms(org.number, message.from, reply)
}

// Returns the text to send him. The draft row is locked for the whole step, so
// two quick texts are handled one after the other.
async function saveOwnerMessage(
  org: { id: string; timezone: string },
  message: OwnerMessage,
): Promise<string | null> {
  await db
    .insert(ownerDraft)
    .values({ organizationId: org.id, text: '', lastTwilioSid: '' })
    .onConflictDoNothing()
  return db.transaction(async (tx) => {
    const [draft] = await tx
      .select()
      .from(ownerDraft)
      .where(eq(ownerDraft.organizationId, org.id))
      .for('update')
    if (!draft || draft.lastTwilioSid === message.sid) return null // retry

    const active =
      draft.text !== '' && Date.now() - draft.updatedAt.getTime() < DRAFT_TTL_MS
    const earlier = active
      ? { text: draft.text, savedAsLead: draft.leadId !== null }
      : null
    const text = message.text.trim()
    const extraction = text
      ? await extractLead(text, localDateTime(org.timezone), earlier)
      : null
    if (!extraction) {
      // What he sent before is still there for his next try.
      await tx
        .update(ownerDraft)
        .set({ lastTwilioSid: message.sid })
        .where(eq(ownerDraft.organizationId, org.id))
      return smsFr.ownerUnreadable(newLeadUrl())
    }

    const continues = earlier !== null && !extraction.newCustomer
    const saveDraft = (leadId: string | null, draftText: string) =>
      tx
        .update(ownerDraft)
        .set({
          text: draftText,
          leadId,
          lastTwilioSid: message.sid,
          updatedAt: new Date(),
        })
        .where(eq(ownerDraft.organizationId, org.id))
    const allText = continues ? `${earlier.text}\n${text}` : text
    const said = saidDetails(extraction, org.timezone)
    const saidNothing = Object.keys(said).length === 0

    if (continues && draft.leadId) {
      await saveDraft(draft.leadId, saidNothing ? earlier.text : allText)
      if (saidNothing) return null // « merci »
      const [updated] = await tx
        .update(lead)
        .set(said)
        .where(eq(lead.id, draft.leadId))
        .returning()
      if (!updated) return null
      await linkCall(tx, message.sid, updated.id)
      return savedReply(updated, extraction, false)
    }

    if (saidNothing) {
      await saveDraft(null, continues ? earlier.text : '')
      return continues ? smsFr.ownerNeedsPhone : smsFr.ownerHelp
    }
    if (!extraction.callerPhone) {
      await saveDraft(null, allText)
      return smsFr.ownerNeedsPhone
    }
    const created = await insertManualLead(tx, org, {
      callerPhone: extraction.callerPhone,
      callerName: extraction.callerName,
      address: extraction.address,
      jobDescription: extraction.jobDescription,
      // The label is rebuilt from the window; the note only when no date.
      callbackFrom: extraction.callbackFrom,
      callbackUntil: extraction.callbackUntil,
      callbackTime:
        extraction.callbackFrom || extraction.callbackUntil
          ? null
          : extraction.callbackTime,
      urgency: extraction.urgency,
      serviceId: null,
    })
    await saveDraft(created.id, allText)
    await linkCall(tx, message.sid, created.id)
    return savedReply(created, extraction, true)
  })
}

// So deleting the lead also deletes what he dictated. No row for a text.
async function linkCall(
  tx: Pick<typeof db, 'update'>,
  sid: string,
  leadId: string,
) {
  await tx.update(phoneCall).set({ leadId }).where(eq(phoneCall.callSid, sid))
}

function savedReply(
  saved: typeof lead.$inferSelect,
  extraction: LeadExtraction,
  created: boolean,
): string {
  return smsFr.ownerLeadSaved({
    created,
    lead: saved,
    missing: missingDetails(saved),
    toCheck: extraction.toCheck,
    leadUrl: leadUrl(saved.id),
  })
}
