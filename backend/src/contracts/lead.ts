import { z } from 'zod'
import { toCanadianE164 } from '../lib/phone.js'

export const leadIntakeStatuses = [
  'in_progress',
  'completed',
  'abandoned',
] as const
export const leadStatuses = ['new', 'contacted', 'won', 'lost'] as const
// phone = missed call or text from a customer. manual = added by the handyman.
export const leadSources = ['phone', 'manual'] as const
export const messageDirections = ['inbound', 'outbound'] as const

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
  callbackTime: z.string().nullable(),
  urgent: z.boolean(),
  safetyFlag: z.boolean(),
  intakeStatus: z.enum(leadIntakeStatuses),
  status: z.enum(leadStatuses),
  hasVoicemail: z.boolean(),
  voicemailDurationSeconds: z.number().int().nullable(),
  voicemailTranscript: z.string().nullable(),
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
  urgent: z.boolean(),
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

// POST /api/leads: a lead the handyman adds himself.
export const createLeadInputSchema = z.object({
  callerPhone: z
    .string()
    .max(40)
    .refine((phone) => toCanadianE164(phone) !== null, {
      message: 'Enter a Canadian phone number',
    }),
  callerName: optionalText(120),
  address: optionalText(200),
  jobDescription: optionalText(2000),
  callbackTime: optionalText(200),
  urgent: z.boolean(),
})

// PATCH /api/leads/:leadId: only the fields sent are changed.
export const updateLeadInputSchema = createLeadInputSchema
  .extend({ status: z.enum(leadStatuses) })
  .partial()
  .refine(
    (input) => Object.values(input).some((value) => value !== undefined),
    { message: 'Nothing to update' },
  )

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
  urgent: z.boolean(),
  // Details that look wrong (unknown city, past time): kept, but to verify.
  toCheck: z.array(z.enum(draftChecks)),
})

export type LeadStatus = (typeof leadStatuses)[number]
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
