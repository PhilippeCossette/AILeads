// The area must exist and the callback time must make sense. The model reads
// what the caller meant (rules below); code then checks its answer against the
// official list of cities and the clock, so we never rely on the model alone.
import type { LeadUrgency } from '../contracts/lead.js'
import { isQuebecCity } from '../lib/quebec-area.js'
import {
  calendar,
  callbackLabel,
  isComingMoment,
  isLocalDateTime,
  localToInstant,
} from '../lib/time.js'

// Shared by the voicemail analysis, the SMS assistant and the owner's leads.
export const DETAIL_RULES = `Dates:
- Every date you write is a real date from the calendar provided, in the business's time zone. Never write a relative word (« demain », « hier », « après-demain », « ce soir », « lundi prochain », "tomorrow") in any field: turn it into the date. In the job description too: « depuis hier » → « depuis le mercredi 30 décembre ».

Area:
- "address": the area the caller gave (city, neighbourhood or sector), spelled correctly, e.g. « Rosemont, Montréal ». Keep a street address only if the caller gave one. Null if they gave no place.
- "city": the official name of the Quebec municipality that area is in today, e.g. Rosemont → Montréal, Saint-Hubert → Longueuil, Chicoutimi → Saguenay.
- If the place does not exist but clearly sounds like a real Quebec place, it was misheard or misspelled: use the real one in both fields (e.g. « à Olival » → Laval).
- If you don't recognize the place, if it is outside Quebec, or if it is too vague (« chez nous », « le nord »), set "city" to null and keep their words in "address". Never pick a city at random.

Callback time (local time, YYYY-MM-DDTHH:MM):
- "callbackFrom": the first moment that suits them. « après 17 h » today → today 17:00; « demain matin » → tomorrow 08:00; « demain » → tomorrow 00:00; null when they can be called right away.
- "callbackUntil": the last moment that suits them. « demain matin » → tomorrow 12:00; a day without an hour → that day 23:59; « après 17 h » without a day → today 23:59; « avant 16 h » → today 16:00. Null when there is no limit.
- Morning is 08:00–12:00, afternoon 12:00–17:00, evening 17:00–21:00. An hour from 1 to 7 without more precision means the afternoon or evening: nobody calls a tradesperson back at 3 a.m.
- If the hour they gave today is already past, or if the date does not exist, still write the date they said. Do not move it to another day.
- "callbackNote": only when they gave a time that is not a date: « n'importe quand », « dès que possible », « le soir en semaine ». Short, in French. Null otherwise.
- Set all three to null when they said nothing about when to call back.`

// The same levels everywhere. Code adds the 911 check on its own.
export const URGENCY_RULES = `Urgency ("urgency"):
- "emergency": danger for people or the building right now: fire, smoke, sparks, gas smell, carbon monoxide, electric shock, water reaching the electrical panel, flooding that keeps spreading, a ceiling about to fall.
- "today": cannot wait until tomorrow: an active water leak, a toilet or drain backing up, no heat when it is cold, no power or no hot water in the whole home, locked out, a broken door or window that won't close, a sump pump that stopped.
- "this_week": it blocks daily life but is stable: a leak that stopped, a broken appliance, one circuit out, a stuck door.
- "flexible": renovations, painting, installing something new, a quote, maintenance.
- If the caller says it is urgent, use at least "today". If they say it can wait, don't go above "this_week" unless there is danger.
- Null only when you don't know the job yet.`

export function dateContext(localNow: string): string {
  return `Current local time: ${localNow}\nCalendar: ${calendar(localNow, 14).join(', ')}`
}

export function isAreaKnown(city: string | null): boolean {
  return city !== null && isQuebecCity(city)
}

export function isCallbackPossible(
  until: string | null,
  localNow: string,
): boolean {
  return until === null || isComingMoment(until, localNow)
}

export function isUrgent(urgency: LeadUrgency | null): boolean {
  return urgency === 'emergency' || urgency === 'today'
}

// What the model read, in local time.
export type CallbackWindow = {
  callbackFrom: string | null
  callbackUntil: string | null
  callbackNote: string | null
}

export type CallbackColumns = {
  callbackFrom: Date | null
  callbackUntil: Date | null
  callbackTime: string | null
}

// What is saved on the lead: the window as instants, and the label written
// by code (never by the model). Invalid or reversed moments are dropped.
export function callbackColumns(
  window: CallbackWindow,
  timezone: string,
  localNow: string,
): CallbackColumns {
  let from =
    window.callbackFrom && isLocalDateTime(window.callbackFrom)
      ? window.callbackFrom
      : null
  let until =
    window.callbackUntil && isLocalDateTime(window.callbackUntil)
      ? window.callbackUntil
      : null
  if (from && until && from > until) {
    from = null
    until = null
  }
  return {
    callbackFrom: from ? localToInstant(from, timezone) : null,
    callbackUntil: until ? localToInstant(until, timezone) : null,
    callbackTime:
      callbackLabel(from, until, localNow) ??
      (window.callbackNote?.trim() || null),
  }
}
