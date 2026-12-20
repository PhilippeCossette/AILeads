import { z } from 'zod'

export const leadIntakeStatuses = [
  'in_progress',
  'completed',
  'abandoned',
] as const
export const leadStatuses = ['new', 'contacted', 'won', 'lost'] as const
export const messageDirections = ['inbound', 'outbound'] as const

// GET /api/leads/:leadId and /api/leads/:leadId/voicemail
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
  createdAt: z.string(),
  messages: z.array(leadMessageSchema),
})

export type LeadIntakeStatus = (typeof leadIntakeStatuses)[number]
export type LeadIdParams = z.infer<typeof leadIdParamsSchema>
export type LeadMessage = z.infer<typeof leadMessageSchema>
export type LeadResponse = z.infer<typeof leadResponseSchema>
