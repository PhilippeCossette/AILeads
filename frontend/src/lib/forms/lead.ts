import type {
  CreateLeadInput,
  LeadDraft,
  LeadResponse,
  UpdateLeadInput,
} from 'backend/src/contracts/lead'
import { z } from 'zod'
import { t } from '../i18n'
import { formatPhoneNumber } from '../phone'

// Client-side validation for UX only; the backend is the real validation.
// Same limits as backend/src/contracts/lead.ts.
const v = t.validation
export const LEAD_DRAFT_TEXT_MAX = 2000

const optionalText = (max: number) => z.string().trim().max(max, v.textMax(max))

export const leadFormSchema = z.object({
  callerPhone: z
    .string()
    .trim()
    .min(1, v.required)
    // Empty already has its own message.
    .refine(
      (phone) =>
        phone === '' || /^\+?1?\d{10}$/.test(phone.replace(/[\s().-]/g, '')),
      { message: v.phone },
    ),
  callerName: optionalText(120),
  address: optionalText(200),
  jobDescription: optionalText(2000),
  callbackTime: optionalText(200),
  urgent: z.boolean(),
})
export type LeadFormValues = z.infer<typeof leadFormSchema>

type LeadDetails = Pick<LeadResponse, keyof LeadFormValues>

export function toLeadFormValues(lead: LeadDetails | null): LeadFormValues {
  return {
    callerPhone: lead ? formatPhoneNumber(lead.callerPhone) : '',
    callerName: lead?.callerName ?? '',
    address: lead?.address ?? '',
    jobDescription: lead?.jobDescription ?? '',
    callbackTime: lead?.callbackTime ?? '',
    urgent: lead?.urgent ?? false,
  }
}

// What the AI understood wins; what it didn't hear keeps what is in the form.
export function applyDraft(
  values: LeadFormValues,
  draft: LeadDraft,
): LeadFormValues {
  return {
    callerPhone: draft.callerPhone
      ? formatPhoneNumber(draft.callerPhone)
      : values.callerPhone,
    callerName: draft.callerName ?? values.callerName,
    address: draft.address ?? values.address,
    jobDescription: draft.jobDescription ?? values.jobDescription,
    callbackTime: draft.callbackTime ?? values.callbackTime,
    urgent: draft.urgent || values.urgent,
  }
}

export function toLeadInput(values: LeadFormValues): CreateLeadInput {
  return {
    callerPhone: values.callerPhone.trim(),
    callerName: values.callerName.trim() || null,
    address: values.address.trim() || null,
    jobDescription: values.jobDescription.trim() || null,
    callbackTime: values.callbackTime.trim() || null,
    urgent: values.urgent,
  }
}

// An unchanged phone number is not sent: a caller's number may be foreign,
// which the backend refuses for a new one.
export function toLeadChanges(
  values: LeadFormValues,
  lead: LeadDetails,
): UpdateLeadInput {
  const { callerPhone, ...details } = toLeadInput(values)
  return callerPhone === formatPhoneNumber(lead.callerPhone)
    ? details
    : { ...details, callerPhone }
}
