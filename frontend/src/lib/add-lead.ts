import type { LeadDraft } from 'backend/src/contracts/lead'

// How he adds a lead. In the URL (?add=voice) so the panel opens over the
// current page, and the phone's back button closes it.
export const addLeadModes = ['voice', 'manual'] as const
export type AddLeadMode = (typeof addLeadModes)[number]
export type AddLeadSearch = { add?: AddLeadMode }

export function parseAddLeadSearch(
  search: Record<string, unknown>,
): AddLeadSearch {
  const add = addLeadModes.find((mode) => mode === search.add)
  return add ? { add } : {}
}

// The AI could not read what he said: his words go in the job field, so
// nothing is lost.
export function draftFromText(text: string): LeadDraft {
  return {
    callerPhone: null,
    callerName: null,
    address: null,
    jobDescription: text.trim() || null,
    callbackTime: null,
    callbackFrom: null,
    callbackUntil: null,
    urgency: null,
    toCheck: [],
  }
}

export const leadDetails = ['phone', 'name', 'area', 'job', 'callback'] as const
export type LeadDetail = (typeof leadDetails)[number]

// What he forgot to say, in the order of the reminder.
export function missingDetails(draft: LeadDraft): LeadDetail[] {
  const heard: Record<LeadDetail, boolean> = {
    phone: Boolean(draft.callerPhone),
    name: Boolean(draft.callerName),
    area: Boolean(draft.address),
    job: Boolean(draft.jobDescription),
    callback: Boolean(
      draft.callbackTime || draft.callbackFrom || draft.callbackUntil,
    ),
  }
  return leadDetails.filter((detail) => !heard[detail])
}
