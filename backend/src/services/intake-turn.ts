// Pure rules for one AI turn: what to text back and what to save on the lead.
// No I/O here, so the safety rules are unit-tested directly.
import { smsFr } from '../lib/i18n/sms.fr.js'
import { isAreaKnown, isCallbackPossible } from './detail-checks.js'
import type { IntakeTurn } from './intake-ai.service.js'

export const MAX_AI_TURNS = 8

export type LeadFields = {
  callerName: string | null
  address: string | null
  jobDescription: string | null
  callbackTime: string | null
  urgent: boolean
  safetyFlag: boolean
  aiTurns: number
}

export type TurnInput = {
  businessName: string
  current: LeadFields
  turn: IntakeTurn | null // null = the AI could not be used
  danger: boolean // the 911 keyword check matched the caller's new text(s)
  textedIn: boolean // first reply to a caller who texted without calling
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
  current,
  turn,
  danger,
  textedIn,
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
  const impossibleTime =
    turn !== null &&
    turn.callbackTime !== null &&
    turn.callbackTime !== current.callbackTime &&
    !isCallbackPossible(turn.callbackUntil, localNow) &&
    mayAsk(smsFr.impossibleTime)
  const question = unknownArea
    ? smsFr.unknownArea
    : impossibleTime
      ? smsFr.impossibleTime
      : null
  const closing =
    turn !== null && (lastTurn || (turn.complete && question === null))
  const reply = !turn
    ? smsFr.aiFallback(business)
    : closing
      ? smsFr.closing(business)
      : (question ?? (turn.reply || smsFr.aiFallback(business)))
  const body = [
    danger ? smsFr.emergencyPrefix : null,
    textedIn ? smsFr.aiNotice(business) : null,
    reply,
  ]
    .filter((part) => part !== null)
    .join('\n')

  return {
    body,
    closing,
    fields: {
      aiTurns,
      // Keep what we have when the AI returns null for a field.
      callerName: turn?.callerName ?? current.callerName,
      address: (unknownArea ? null : turn?.address) ?? current.address,
      jobDescription: turn?.jobDescription ?? current.jobDescription,
      callbackTime:
        (impossibleTime ? null : turn?.callbackTime) ?? current.callbackTime,
      // The 911 check decides on its own; the AI can only add urgency.
      urgent: current.urgent || danger || (turn?.urgent ?? false),
      safetyFlag: current.safetyFlag || danger,
    },
  }
}
