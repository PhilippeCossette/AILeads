// The area must exist and the callback time must make sense. The model reads
// what the caller meant (rules below); code then checks its answer against the
// official list of cities and the clock, so we never rely on the model alone.
import { isQuebecCity } from '../lib/quebec-area.js'
import { calendar, isComingMoment } from '../lib/time.js'

// Shared by the voicemail analysis and the SMS assistant.
export const DETAIL_RULES = `Area:
- "address": the area the caller gave (city, neighbourhood or sector), spelled correctly, e.g. « Rosemont, Montréal ». Keep a street address only if the caller gave one. Null if they gave no place.
- "city": the official name of the Quebec municipality that area is in today, e.g. Rosemont → Montréal, Saint-Hubert → Longueuil, Chicoutimi → Saguenay.
- If the place does not exist but clearly sounds like a real Quebec place, it was misheard or misspelled: use the real one in both fields (e.g. « à Olival » → Laval).
- If you don't recognize the place, if it is outside Quebec, or if it is too vague (« chez nous », « le nord »), set "city" to null and keep their words in "address". Never pick a city at random.

Callback time:
- "callbackTime": when the caller wants to be called back, short, in French, with the day and date when they gave a day: « demain (mercredi 30 décembre) après 17 h ». Use the calendar provided.
- "callbackUntil": the last moment that suits them, as YYYY-MM-DDTHH:MM local time. For « demain matin », tomorrow at 12:00; for a day without an hour, that day at 23:59; for « après 17 h » without a day, today at 23:59. Null when there is no limit (« n'importe quand », « dès que possible », « le soir en semaine »).
- An hour from 1 to 7 without more precision means the afternoon or evening: nobody calls a tradesperson back at 3 a.m.
- If the hour they gave today is already past, or if the date does not exist, still write that date in "callbackUntil" as they said it. Do not move it to another day.
- Set both to null when what they said is not a time.`

export function dateContext(localNow: string): string {
  return `Current local time: ${localNow}\nCalendar: ${calendar(localNow, 10).join(', ')}`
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
