import { z } from 'zod'
import { leadFitIssues, leadFlags, leadUrgencies } from './lead.js'

export const PREVIEW_MESSAGES_MAX = 12
export const PREVIEW_TEXT_MAX = 500

// POST /api/assistant/preview: the owner plays a client. The conversation
// after our first SMS, ending with the client's text. Nothing is sent or saved.
export const assistantPreviewInputSchema = z.object({
  messages: z
    .array(
      z.object({
        direction: z.enum(['inbound', 'outbound']),
        body: z.string().trim().min(1).max(PREVIEW_TEXT_MAX),
      }),
    )
    .min(1)
    .max(PREVIEW_MESSAGES_MAX)
    .refine((messages) => messages.at(-1)?.direction === 'inbound', {
      message: 'The last message must be the client’s',
    }),
})

export const assistantPreviewResponseSchema = z.object({
  // The SMS the client would get now.
  reply: z.string(),
  // True when the conversation would end here (summary sent to the owner).
  closing: z.boolean(),
  // What the lead would hold so far.
  fields: z.object({
    callerName: z.string().nullable(),
    address: z.string().nullable(),
    jobDescription: z.string().nullable(),
    callbackTime: z.string().nullable(),
    urgency: z.enum(leadUrgencies).nullable(),
    serviceName: z.string().nullable(),
    fitIssue: z.enum(leadFitIssues).nullable(),
    flags: z.array(z.enum(leadFlags)),
    openQuestions: z.array(z.string()),
  }),
})

// GET /api/assistant/preview: the first SMS a caller gets after a missed call.
export const assistantFirstMessageResponseSchema = z.object({
  firstMessage: z.string(),
})

export type AssistantPreviewInput = z.infer<typeof assistantPreviewInputSchema>
export type AssistantPreviewResponse = z.infer<
  typeof assistantPreviewResponseSchema
>
export type AssistantFirstMessageResponse = z.infer<
  typeof assistantFirstMessageResponseSchema
>
