import { z } from 'zod'

export const leadIntakeStatuses = [
  'in_progress',
  'completed',
  'abandoned',
] as const
export const leadStatuses = ['new', 'contacted', 'won', 'lost'] as const
export const messageDirections = ['inbound', 'outbound'] as const

// /api/leads/:leadId and /api/leads/:leadId/voicemail
export const leadIdParamsSchema = z.object({
  leadId: z.uuid(),
})

// GET /api/leads/:leadId/calls/:callId/recording
export const leadCallParamsSchema = leadIdParamsSchema.extend({
  callId: z.uuid(),
})

export const leadMessageSchema = z.object({
  direction: z.enum(messageDirections),
  body: z.string(),
  createdAt: z.string(),
})

// An answered call. The transcript is null if the caller refused the recording
// or if it could not be transcribed.
export const leadCallSchema = z.object({
  id: z.string(),
  createdAt: z.string(),
  hasRecording: z.boolean(),
  durationSeconds: z.number().int().nullable(),
  transcript: z.string().nullable(),
})

export const leadResponseSchema = z.object({
  id: z.string(),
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
  calls: z.array(leadCallSchema),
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
// month in the organization's timezone. byStatus: all time.
export const leadSummaryResponseSchema = z.object({
  monthCount: z.number().int(),
  byStatus: z.object({
    new: z.number().int(),
    contacted: z.number().int(),
    won: z.number().int(),
    lost: z.number().int(),
  }),
})

// PATCH /api/leads/:leadId
export const updateLeadInputSchema = z.object({
  status: z.enum(leadStatuses),
})

export type LeadStatus = (typeof leadStatuses)[number]
export type LeadListQuery = z.infer<typeof leadListQuerySchema>
export type LeadListItem = z.infer<typeof leadListItemSchema>
export type LeadListResponse = z.infer<typeof leadListResponseSchema>
export type LeadSummaryResponse = z.infer<typeof leadSummaryResponseSchema>
export type UpdateLeadInput = z.infer<typeof updateLeadInputSchema>
export type LeadIntakeStatus = (typeof leadIntakeStatuses)[number]
export type LeadIdParams = z.infer<typeof leadIdParamsSchema>
export type LeadCallParams = z.infer<typeof leadCallParamsSchema>
export type LeadCall = z.infer<typeof leadCallSchema>
export type LeadMessage = z.infer<typeof leadMessageSchema>
export type LeadResponse = z.infer<typeof leadResponseSchema>
