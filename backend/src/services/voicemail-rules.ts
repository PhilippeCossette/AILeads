// Pure rules after a voicemail was analysed: what to save on the lead and
// what to text the caller. No I/O here, so they are unit-tested directly.
import { z } from 'zod'
import { smsFr } from '../lib/i18n/sms.fr.js'
import type { MissingDetail } from '../lib/i18n/sms.fr.js'
import type { CallAnalysis } from './call-analysis.service.js'

export type CallFields = Record<MissingDetail, string | null> & {
  urgent: boolean
  safetyFlag: boolean
}

const DETAILS: MissingDetail[] = [
  'callerName',
  'address',
  'jobDescription',
  'callbackTime',
]

const transcriptionDataSchema = z.object({ transcript: z.string() })

// Twilio's TranscriptionData, e.g. {"transcript":"allô","confidence":0.9}
export function transcribedText(data: string): string | null {
  try {
    const parsed = transcriptionDataSchema.safeParse(JSON.parse(data))
    return (parsed.data?.transcript.trim() ?? '') || null
  } catch {
    return null
  }
}

// Only fills what is empty: details already on the lead are never replaced.
export function mergeAnalysis(
  current: CallFields,
  analysis: CallAnalysis | null,
  danger: boolean,
): CallFields {
  return {
    callerName: current.callerName ?? analysis?.callerName ?? null,
    address: current.address ?? analysis?.address ?? null,
    jobDescription: current.jobDescription ?? analysis?.jobDescription ?? null,
    callbackTime: current.callbackTime ?? analysis?.callbackTime ?? null,
    urgent: current.urgent || danger || (analysis?.urgent ?? false),
    safetyFlag: current.safetyFlag || danger,
  }
}

export function missingDetails(fields: CallFields): MissingDetail[] {
  return DETAILS.filter((key) => fields[key] === null)
}

// The text after a voicemail. Null = nothing is missing, so no text. A danger
// word always sends the 911 warning, even when the request is complete.
export function voicemailReply(input: {
  businessName: string
  missing: MissingDetail[]
  danger: boolean
}): string | null {
  const { businessName, missing, danger } = input
  const question =
    missing.length === 0
      ? null
      : missing.length === DETAILS.length
        ? smsFr.firstMessage({ businessName })
        : smsFr.missingDetails({ businessName, missing })
  const parts = [danger ? smsFr.emergencyPrefix : null, question].filter(
    (part) => part !== null,
  )
  return parts.length > 0 ? parts.join('\n') : null
}
