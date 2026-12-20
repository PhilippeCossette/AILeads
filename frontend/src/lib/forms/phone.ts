import type { QuebecAreaCode } from 'backend/src/contracts/phone-number'
import { z } from 'zod'
import { t } from '../i18n'

// Client-side validation for UX only; the backend is the real validation.
const v = t.validation

// Same values as backend/src/contracts/phone-number.ts (types only may be
// imported from the backend; `satisfies` catches a code the backend dropped).
export const QUEBEC_AREA_CODES = [
  '514',
  '438',
  '450',
  '579',
  '418',
  '581',
  '819',
  '873',
  '367',
] as const satisfies readonly QuebecAreaCode[]
export const VOICEMAIL_GREETING_MAX = 500

export const alertPhoneFormSchema = z.object({
  phone: z
    .string()
    .trim()
    .min(1, v.required)
    .refine((phone) => /^\+?1?\d{10}$/.test(phone.replace(/[\s().-]/g, '')), {
      message: v.phone,
    }),
})

export const verifyCodeFormSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, v.code),
})

export const voicemailGreetingFormSchema = z.object({
  greeting: z
    .string()
    .trim()
    .min(1, v.required)
    .max(VOICEMAIL_GREETING_MAX, v.greetingMax(VOICEMAIL_GREETING_MAX)),
})
