import { z } from 'zod'

export const quebecAreaCodes = [
  '514',
  '438',
  '450',
  '579',
  '418',
  '581',
  '819',
  '873',
  '367',
] as const

export const VOICEMAIL_GREETING_MAX = 500

// POST /api/phone-number
export const provisionPhoneNumberInputSchema = z.object({
  areaCode: z.enum(quebecAreaCodes),
})

// POST /api/phone-number/alert-phone. Any common format; the service turns it
// into E.164 and rejects non-Canadian numbers.
export const alertPhoneInputSchema = z.object({
  phone: z.string().trim().min(10).max(20),
})

// POST /api/phone-number/alert-phone/verify
export const verifyAlertPhoneInputSchema = z.object({
  code: z.string().regex(/^\d{6}$/, 'Code must be 6 digits'),
})

// PUT /api/phone-number/voicemail-greeting. null = back to the default greeting.
export const voicemailGreetingInputSchema = z.object({
  greeting: z.string().trim().min(1).max(VOICEMAIL_GREETING_MAX).nullable(),
})

// Response of every /api/phone-number route.
export const phoneNumberResponseSchema = z.object({
  phoneNumber: z.object({ e164: z.string(), createdAt: z.string() }).nullable(),
  alertPhone: z.object({ e164: z.string(), verified: z.boolean() }).nullable(),
  voicemailGreeting: z.string().nullable(),
  defaultVoicemailGreeting: z.string(),
  // Greeting in his own voice, played instead of the typed one. A new recording
  // gets a new id. Audio: GET /api/phone-number/greeting-recording.
  greetingRecordingId: z.uuid().nullable(),
})

export type QuebecAreaCode = (typeof quebecAreaCodes)[number]
export type ProvisionPhoneNumberInput = z.infer<
  typeof provisionPhoneNumberInputSchema
>
export type AlertPhoneInput = z.infer<typeof alertPhoneInputSchema>
export type VerifyAlertPhoneInput = z.infer<typeof verifyAlertPhoneInputSchema>
export type VoicemailGreetingInput = z.infer<
  typeof voicemailGreetingInputSchema
>
export type PhoneNumberResponse = z.infer<typeof phoneNumberResponseSchema>
