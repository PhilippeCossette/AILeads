import type {
  CreateLeadInput,
  LeadDraft,
  LeadResponse,
  LeadUrgency,
  UpdateLeadInput,
} from 'backend/src/contracts/lead'
import { z } from 'zod'
import { t } from '../i18n'
import { formatPhoneNumber } from '../phone'

// Client-side validation for UX only; the backend is the real validation.
// Same limits as backend/src/contracts/lead.ts.
const v = t.validation
export const LEAD_DRAFT_TEXT_MAX = 2000

// A select can't hold an empty value: « Non précisé » is this.
export const NONE = 'none'

// Most urgent first, as in the select.
export const leadUrgencies = [
  'emergency',
  'today',
  'this_week',
  'flexible',
] as const satisfies readonly LeadUrgency[]

// When in the day to call back. Same hours as the assistant
// (backend/src/services/detail-checks.ts). custom = a window that is none of
// these (« après 17 h », several days): kept as it was.
export const callbackPeriods = [
  'day',
  'morning',
  'afternoon',
  'evening',
] as const
export type CallbackPeriod = (typeof callbackPeriods)[number] | 'custom'
const PERIOD_HOURS: Record<(typeof callbackPeriods)[number], [string, string]> =
  {
    day: ['00:00', '23:59'],
    morning: ['08:00', '12:00'],
    afternoon: ['12:00', '17:00'],
    evening: ['17:00', '21:00'],
  }

// "YYYY-MM-DD" on his device, some days from now.
export function localDay(daysAhead: number, now: Date = new Date()): string {
  const day = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + daysAhead,
  )
  const two = (value: number) => String(value).padStart(2, '0')
  return `${day.getFullYear()}-${two(day.getMonth() + 1)}-${two(day.getDate())}`
}

type CallbackWindow = { from: string | null; until: string | null }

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
  // "YYYY-MM-DD" from the date input, or empty = no date (the note is used).
  callbackDate: z
    .string()
    .refine((date) => date === '' || /^\d{4}-\d{2}-\d{2}$/.test(date), {
      message: v.date,
    }),
  callbackPeriod: z.enum([...callbackPeriods, 'custom']),
  callbackCustom: z
    .object({ from: z.string().nullable(), until: z.string().nullable() })
    .nullable(),
  callbackNote: optionalText(200),
  urgency: z.enum([...leadUrgencies, NONE]),
  serviceId: z.string(),
})
export type LeadFormValues = z.infer<typeof leadFormSchema>

type LeadDetails = Pick<
  LeadResponse,
  | 'callerPhone'
  | 'callerName'
  | 'address'
  | 'jobDescription'
  | 'callbackTime'
  | 'callbackFrom'
  | 'callbackUntil'
  | 'urgency'
  | 'serviceId'
>

type CallbackValues = Pick<
  LeadFormValues,
  'callbackDate' | 'callbackPeriod' | 'callbackCustom' | 'callbackNote'
>

// A saved window → date + time of day. A note only counts with no window.
function toCallbackValues(
  window: CallbackWindow,
  note: string | null,
): CallbackValues {
  const { from, until } = window
  if (!from && !until) {
    return {
      callbackDate: '',
      callbackPeriod: 'day',
      callbackCustom: null,
      callbackNote: note ?? '',
    }
  }
  const day = (from ?? until ?? '').slice(0, 10)
  const period = callbackPeriods.find((key) => {
    const [start, end] = PERIOD_HOURS[key]
    return from === `${day}T${start}` && until === `${day}T${end}`
  })
  return {
    callbackDate: day,
    callbackPeriod: period ?? 'custom',
    callbackCustom: period ? null : { from, until },
    callbackNote: '',
  }
}

function toCallbackWindow(values: CallbackValues): CallbackWindow {
  if (!values.callbackDate) return { from: null, until: null }
  if (values.callbackPeriod === 'custom') {
    return values.callbackCustom ?? { from: null, until: null }
  }
  const [start, end] = PERIOD_HOURS[values.callbackPeriod]
  return {
    from: `${values.callbackDate}T${start}`,
    until: `${values.callbackDate}T${end}`,
  }
}

// What the AI doubts about the callback is shown until he changes it.
export function callbackKey(values: CallbackValues): string {
  return [values.callbackDate, values.callbackPeriod, values.callbackNote].join(
    '|',
  )
}

export function toLeadFormValues(lead: LeadDetails | null): LeadFormValues {
  const hasWindow = Boolean(lead?.callbackFrom || lead?.callbackUntil)
  return {
    callerPhone: lead ? formatPhoneNumber(lead.callerPhone) : '',
    callerName: lead?.callerName ?? '',
    address: lead?.address ?? '',
    jobDescription: lead?.jobDescription ?? '',
    // With a window, callbackTime is only its label.
    ...toCallbackValues(
      { from: lead?.callbackFrom ?? null, until: lead?.callbackUntil ?? null },
      hasWindow ? null : (lead?.callbackTime ?? null),
    ),
    urgency: lead?.urgency ?? NONE,
    serviceId: lead?.serviceId ?? NONE,
  }
}

// What the AI understood wins; what it didn't hear keeps what is in the form.
export function applyDraft(
  values: LeadFormValues,
  draft: LeadDraft,
): LeadFormValues {
  const heardWindow = Boolean(draft.callbackFrom || draft.callbackUntil)
  const callback =
    heardWindow || draft.callbackTime
      ? toCallbackValues(
          { from: draft.callbackFrom, until: draft.callbackUntil },
          heardWindow ? null : draft.callbackTime,
        )
      : null
  return {
    ...values,
    callerPhone: draft.callerPhone
      ? formatPhoneNumber(draft.callerPhone)
      : values.callerPhone,
    callerName: draft.callerName ?? values.callerName,
    address: draft.address ?? values.address,
    jobDescription: draft.jobDescription ?? values.jobDescription,
    ...callback,
    urgency: draft.urgency ?? values.urgency,
  }
}

export function toLeadInput(values: LeadFormValues): CreateLeadInput {
  const window = toCallbackWindow(values)
  const hasWindow = Boolean(window.from || window.until)
  return {
    callerPhone: values.callerPhone.trim(),
    callerName: values.callerName.trim() || null,
    address: values.address.trim() || null,
    jobDescription: values.jobDescription.trim() || null,
    callbackFrom: window.from,
    callbackUntil: window.until,
    // The server writes the label of a window.
    callbackTime: hasWindow ? null : values.callbackNote.trim() || null,
    urgency: values.urgency === NONE ? null : values.urgency,
    serviceId: values.serviceId === NONE ? null : values.serviceId,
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
