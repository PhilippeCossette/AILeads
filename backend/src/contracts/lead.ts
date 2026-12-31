import { z } from 'zod'
import { toCanadianE164 } from '../lib/phone.js'
import { isLocalDateTime } from '../lib/time.js'

export const leadIntakeStatuses = [
  'in_progress',
  'completed',
  'abandoned',
] as const
export const leadStatuses = ['new', 'contacted', 'won', 'lost'] as const
// phone = missed call or text from a customer. manual = added by the handyman.
export const leadSources = ['phone', 'manual'] as const
export const messageDirections = ['inbound', 'outbound'] as const
// emergency = danger now; today = can't wait (leak, no heat, lockout);
// this_week = blocking but stable; flexible = renovations, quotes.
export const leadUrgencies = [
  'emergency',
  'today',
  'this_week',
  'flexible',
] as const
// The job may not be for him (the lead is still kept).
export const leadFitIssues = ['outside_area', 'service_not_offered'] as const
// off_topic = the caller went off the job; abusive = insults or threats
// (kept, but not counted toward the monthly limit).
export const leadFlags = ['off_topic', 'abusive'] as const

// "YYYY-MM-DDTHH:MM" in the business's time zone. The API never uses UTC for
// callbacks, so the browser's own time zone can't shift them.
const localMomentSchema = z
  .string()
  .refine(isLocalDateTime, { message: 'Use YYYY-MM-DDTHH:MM' })

// /api/leads/:leadId and /api/leads/:leadId/voicemail
export const leadIdParamsSchema = z.object({
  leadId: z.uuid(),
})

export const leadMessageSchema = z.object({
  direction: z.enum(messageDirections),
  body: z.string(),
  createdAt: z.string(),
})

export const leadResponseSchema = z.object({
  id: z.string(),
  source: z.enum(leadSources),
  callerPhone: z.string(),
  callerName: z.string().nullable(),
  address: z.string().nullable(),
  jobDescription: z.string().nullable(),
  // The label: « vendredi 1er janvier 2027, après 17 h », or a note.
  callbackTime: z.string().nullable(),
  callbackFrom: z.string().nullable(),
  callbackUntil: z.string().nullable(),
  urgent: z.boolean(),
  urgency: z.enum(leadUrgencies).nullable(),
  serviceId: z.string().nullable(),
  serviceName: z.string().nullable(),
  // What the caller asked that the assistant could not answer.
  openQuestions: z.array(z.string()),
  fitIssue: z.enum(leadFitIssues).nullable(),
  flags: z.array(z.enum(leadFlags)),
  safetyFlag: z.boolean(),
  intakeStatus: z.enum(leadIntakeStatuses),
  status: z.enum(leadStatuses),
  hasVoicemail: z.boolean(),
  voicemailDurationSeconds: z.number().int().nullable(),
  voicemailTranscript: z.string().nullable(),
  voicemailTranscriptClean: z.string().nullable(),
  createdAt: z.string(),
  messages: z.array(leadMessageSchema),
})

// GET /api/leads. The cursor is opaque to the client (see lib/lead-cursor.ts).
export const LEAD_SEARCH_MIN = 2
export const LEAD_SEARCH_MAX = 100
export const leadListQuerySchema = z.object({
  status: z.enum(leadStatuses).optional(),
  q: z.string().trim().min(LEAD_SEARCH_MIN).max(LEAD_SEARCH_MAX).optional(),
  cursor: z.string().max(200).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
})

export const leadListItemSchema = z.object({
  id: z.string(),
  source: z.enum(leadSources),
  callerPhone: z.string(),
  callerName: z.string().nullable(),
  address: z.string().nullable(),
  jobDescription: z.string().nullable(),
  callbackTime: z.string().nullable(),
  urgent: z.boolean(),
  urgency: z.enum(leadUrgencies).nullable(),
  fitIssue: z.enum(leadFitIssues).nullable(),
  flags: z.array(z.enum(leadFlags)),
  safetyFlag: z.boolean(),
  intakeStatus: z.enum(leadIntakeStatuses),
  status: z.enum(leadStatuses),
  hasVoicemail: z.boolean(),
  createdAt: z.string(),
})

export const leadListResponseSchema = z.object({
  leads: z.array(leadListItemSchema),
  nextCursor: z.string().nullable(),
})

// GET /api/leads/summary. monthCount: leads created since the 1st of the
// month in the organization's timezone. missedCallsMonth: the phone leads
// among them (missed calls and texts that became a lead). byStatus: all time.
export const leadSummaryResponseSchema = z.object({
  monthCount: z.number().int(),
  missedCallsMonth: z.number().int(),
  byStatus: z.object({
    new: z.number().int(),
    contacted: z.number().int(),
    won: z.number().int(),
    lost: z.number().int(),
  }),
})

// An empty field is saved as null (« Non précisé »).
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .transform((value) => value || null)

// When to call back: a window in the business's time zone, or a note when
// there is no date (« n'importe quand »). The server writes the label.
const callbackFields = {
  callbackFrom: localMomentSchema.nullable(),
  callbackUntil: localMomentSchema.nullable(),
  callbackTime: optionalText(200),
}
const windowInOrder = (input: {
  callbackFrom?: string | null
  callbackUntil?: string | null
}) =>
  !input.callbackFrom ||
  !input.callbackUntil ||
  input.callbackFrom <= input.callbackUntil
const windowMessage = {
  message: 'callbackUntil must be after callbackFrom',
  path: ['callbackUntil'],
}

const leadFields = {
  callerPhone: z
    .string()
    .max(40)
    .refine((phone) => toCanadianE164(phone) !== null, {
      message: 'Enter a Canadian phone number',
    }),
  callerName: optionalText(120),
  address: optionalText(200),
  jobDescription: optionalText(2000),
  ...callbackFields,
  urgency: z.enum(leadUrgencies).nullable(),
  // One of the business's services (checked on the server).
  serviceId: z.uuid().nullable(),
}

// POST /api/leads: a lead the handyman adds himself.
export const createLeadInputSchema = z
  .object(leadFields)
  .refine(windowInOrder, windowMessage)

// PATCH /api/leads/:leadId: only the fields sent are changed. The three
// callback fields go together. fitIssue can only be cleared.
export const updateLeadInputSchema = z
  .object({
    ...leadFields,
    status: z.enum(leadStatuses),
    fitIssue: z.null(),
  })
  .partial()
  .refine(
    (input) => Object.values(input).some((value) => value !== undefined),
    { message: 'Nothing to update' },
  )
  .refine(
    (input) =>
      [input.callbackFrom, input.callbackUntil, input.callbackTime].every(
        (value) => value === undefined,
      ) ||
      [input.callbackFrom, input.callbackUntil, input.callbackTime].every(
        (value) => value !== undefined,
      ),
    { message: 'Send the three callback fields together' },
  )
  .refine(windowInOrder, windowMessage)

// POST /api/leads/draft: what he said → a filled form. Saves nothing.
export const LEAD_DRAFT_TEXT_MAX = 2000
export const leadDraftInputSchema = z.object({
  text: z.string().trim().min(1).max(LEAD_DRAFT_TEXT_MAX),
})
export const draftChecks = ['address', 'callbackTime'] as const
export const leadDraftSchema = z.object({
  callerPhone: z.string().nullable(),
  callerName: z.string().nullable(),
  address: z.string().nullable(),
  jobDescription: z.string().nullable(),
  callbackTime: z.string().nullable(),
  callbackFrom: z.string().nullable(),
  callbackUntil: z.string().nullable(),
  urgency: z.enum(leadUrgencies).nullable(),
  // Details that look wrong (unknown city, past time): kept, but to verify.
  toCheck: z.array(z.enum(draftChecks)),
})

export type LeadStatus = (typeof leadStatuses)[number]
export type LeadUrgency = (typeof leadUrgencies)[number]
export type LeadFitIssue = (typeof leadFitIssues)[number]
export type LeadFlag = (typeof leadFlags)[number]
export type LeadListQuery = z.infer<typeof leadListQuerySchema>
export type LeadListItem = z.infer<typeof leadListItemSchema>
export type LeadListResponse = z.infer<typeof leadListResponseSchema>
export type LeadSummaryResponse = z.infer<typeof leadSummaryResponseSchema>
export type CreateLeadInput = z.infer<typeof createLeadInputSchema>
export type LeadDraftInput = z.infer<typeof leadDraftInputSchema>
export type LeadDraft = z.infer<typeof leadDraftSchema>
export type DraftCheck = (typeof draftChecks)[number]
export type UpdateLeadInput = z.infer<typeof updateLeadInputSchema>
export type LeadIntakeStatus = (typeof leadIntakeStatuses)[number]
export type LeadIdParams = z.infer<typeof leadIdParamsSchema>
export type LeadMessage = z.infer<typeof leadMessageSchema>
export type LeadResponse = z.infer<typeof leadResponseSchema>
