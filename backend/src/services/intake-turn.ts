// Pure rules for one AI turn: what to text back and what to save on the lead.
// No I/O here, so the safety rules are unit-tested directly.
import type { LeadFitIssue, LeadUrgency } from '../contracts/lead.js'
import { smsFr } from '../lib/i18n/sms.fr.js'
import {
  fitIssueFor,
  mentionsUnknownPrice,
  serviceIdForRef,
} from './business-profile.js'
import type { BusinessProfile } from './business-profile.js'
import {
  callbackColumns,
  isAreaKnown,
  isCallbackPossible,
  isUrgent,
} from './detail-checks.js'
import type { IntakeTurn } from './intake-ai.service.js'

export const MAX_AI_TURNS = 8

export type LeadFields = {
  callerName: string | null
  address: string | null
  jobDescription: string | null
  callbackTime: string | null
  callbackFrom: Date | null
  callbackUntil: Date | null
  urgency: LeadUrgency | null
  urgent: boolean
  serviceId: string | null
  fitIssue: LeadFitIssue | null
  safetyFlag: boolean
  aiTurns: number
}

export type TurnInput = {
  businessName: string
  profile: Pick<BusinessProfile, 'serviceCities' | 'services'>
  current: LeadFields
  turn: IntakeTurn | null // null = the AI could not be used
  danger: boolean // the 911 keyword check matched the caller's new text(s)
  textedIn: boolean // first reply to a caller who texted without calling
  timezone: string
  localNow: string // "2026-12-29T14:05"
  alreadySent: string[] // texts the caller already got from us
}

export type TurnOutcome = {
  body: string
  closing: boolean
  fields: LeadFields
}

export function planTurn({
  businessName,
  profile,
  current,
  turn,
  danger,
  textedIn,
  timezone,
  localNow,
  alreadySent,
}: TurnInput): TurnOutcome {
  const business = { businessName }
  const aiTurns = current.aiTurns + 1
  const lastTurn = aiTurns >= MAX_AI_TURNS
  // Asked once each: if the caller insists, we keep their answer.
  const mayAsk = (question: string) =>
    !lastTurn && !alreadySent.some((body) => body.includes(question))

  const unknownArea =
    turn !== null &&
    turn.address !== null &&
    turn.address !== current.address &&
    !isAreaKnown(turn.city) &&
    mayAsk(smsFr.unknownArea)

  // The label is written by code from the window, never by the model.
  const callback = turn ? callbackColumns(turn, timezone, localNow) : null
  const newCallback =
    callback !== null &&
    callback.callbackTime !== null &&
    callback.callbackTime !== current.callbackTime
  const impossibleTime =
    turn !== null &&
    newCallback &&
    !isCallbackPossible(turn.callbackUntil, localNow) &&
    mayAsk(smsFr.impossibleTime)
  const keepCallback = !newCallback || impossibleTime

  const question = unknownArea
    ? smsFr.unknownArea
    : impossibleTime
      ? smsFr.impossibleTime
      : null
  const closing =
    turn !== null && (lastTurn || (turn.complete && question === null))
  // A price that isn't one of his is never sent.
  const aiReply =
    turn && mentionsUnknownPrice(turn.reply, profile.services)
      ? smsFr.priceLater(business)
      : turn?.reply
  const reply = !turn
    ? smsFr.aiFallback(business)
    : closing
      ? smsFr.closing(business)
      : (question ?? (aiReply || smsFr.aiFallback(business)))

  const fitIssue = turn
    ? fitIssueFor({
        city: turn.city,
        serviceCities: profile.serviceCities,
        serviceMatch: turn.serviceMatch,
      })
    : current.fitIssue
  const fitNotice =
    fitIssue !== null &&
    current.fitIssue === null &&
    mayAsk(smsFr.fitNotice(business))

  const body = [
    danger ? smsFr.emergencyPrefix : null,
    textedIn ? smsFr.aiNotice(business) : null,
    fitNotice ? smsFr.fitNotice(business) : null,
    reply,
  ]
    .filter((part) => part !== null)
    .join('\n')

  // The 911 check decides on its own; the AI can only add urgency.
  const urgency: LeadUrgency | null = danger
    ? 'emergency'
    : (turn?.urgency ?? current.urgency)

  return {
    body,
    closing,
    fields: {
      aiTurns,
      // Keep what we have when the AI returns null for a field.
      callerName: turn?.callerName ?? current.callerName,
      address: (unknownArea ? null : turn?.address) ?? current.address,
      jobDescription: turn?.jobDescription ?? current.jobDescription,
      ...(keepCallback || !callback
        ? {
            callbackTime: current.callbackTime,
            callbackFrom: current.callbackFrom,
            callbackUntil: current.callbackUntil,
          }
        : callback),
      urgency,
      urgent: current.urgent || danger || isUrgent(urgency),
      serviceId:
        serviceIdForRef(profile.services, turn?.serviceRef ?? null) ??
        current.serviceId,
      fitIssue,
      safetyFlag: current.safetyFlag || danger,
    },
  }
}
