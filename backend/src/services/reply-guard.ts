// Code checks on every reply the model writes, before it is texted to a
// caller. Pure, so every rule is unit-tested. A refused reply is written again
// once with the reason; if that fails too, a fixed safe reply is sent.
import { normalizeText } from '../lib/text.js'
import { mentionsUnknownPrice } from './business-profile.js'
import type { ProfileService } from './business-profile.js'

export const MAX_REPLY_LENGTH = 320

export const guardReasons = [
  'too_long',
  'unknown_price',
  'contact',
  'time_promise',
  'language',
] as const
export type GuardReason = (typeof guardReasons)[number]

export type GuardRules = {
  services: ProfileService[]
  // Numbers the reply may contain: the business's and the caller's own.
  allowedPhones: string[]
  // The business's website, if any.
  website: string | null
  // What the caller wrote: a reply in English is fine only if they did.
  callerTexts: string[]
}

// Told to the model when it writes the reply again.
export const GUARD_REASON_TEXT: Record<GuardReason, string> = {
  too_long: `it is longer than ${MAX_REPLY_LENGTH} characters. Write a shorter text.`,
  unknown_price:
    'it gives a price that is not in the business profile. Never give a price that is not written in the profile.',
  contact:
    'it contains a link, an email or a phone number. Never write one, except the business number when asked.',
  time_promise:
    'it promises a visit or arrival time. Never promise when someone will come; say the owner will discuss it when he calls back.',
  language:
    'it is in English while the caller writes French. Write in Quebec French.',
}

const lastTen = (digits: string) => digits.replace(/\D/g, '').slice(-10)

const EMAIL = /[^\s@]+@[^\s@]+\.[a-z]{2,}/i
const LINK =
  /\b(?:https?:\/\/|www\.)\S+|\b[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:ca|com|net|org|info|biz|quebec)\b/gi
// 514 555-1234, (514) 555-1234, 1-514-555-1234, +15145551234
const PHONE = /(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b/g

function hostOf(url: string): string {
  const withScheme = /^https?:\/\//i.test(url) ? url : `https://${url}`
  try {
    return new URL(withScheme).hostname.replace(/^www\./, '').toLowerCase()
  } catch {
    return url.toLowerCase()
  }
}

function hasForeignContact(
  reply: string,
  rules: Pick<GuardRules, 'allowedPhones' | 'website'>,
): boolean {
  if (EMAIL.test(reply)) return true
  const ownHost = rules.website ? hostOf(rules.website) : null
  for (const match of reply.matchAll(LINK)) {
    if (hostOf(match[0]) !== ownHost) return true
  }
  const allowed = new Set(rules.allowedPhones.map(lastTen))
  for (const match of reply.matchAll(PHONE)) {
    if (!allowed.has(lastTen(match[0]))) return true
  }
  return false
}

// « Je serai là à 9 h », « il passera demain », « on arrive dans 30 minutes ».
// A callback (« il vous rappellera demain ») is not a visit and is fine.
const VISIT_VERB =
  /\b(?:serai la|sera la|serons la|seront la|passerai|passera|passerons|arriverai|arrivera|arriverons|arrive|viendrai|viendra|viendrons|interviendra|will be there|will come|will arrive|be there)\b/
const WHEN =
  /\b(?:\d{1,2} ?h(?:\d{2})?|\d{1,2} ?(?:am|pm)|demain|aujourd'hui|ce soir|ce matin|cet apres-midi|tantot|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|dans \d+ (?:minutes?|heures?)|tomorrow|today|tonight)\b/

function promisesATime(reply: string): boolean {
  return normalizeText(reply)
    .split(/[.!?\n]/)
    .some((sentence) => {
      const verb = VISIT_VERB.exec(sentence)
      return verb !== null && WHEN.test(sentence.slice(verb.index))
    })
}

const ENGLISH = new Set(
  'the you your and is are will we please thank thanks what when where can call back name have it to for with this that be our hello hi'.split(
    ' ',
  ),
)
const FRENCH = new Set(
  'le la les de des vous votre vos et est pour merci que quel quelle quand un une bonjour oui non je il du au ce cette pas avec sur'.split(
    ' ',
  ),
)

// A rough count of common words: enough to tell a French text from an
// English one.
export function looksEnglish(text: string): boolean {
  const words = normalizeText(text).match(/[a-z']+/g) ?? []
  let english = 0
  let french = 0
  for (const word of words) {
    if (ENGLISH.has(word)) english += 1
    if (FRENCH.has(word)) french += 1
  }
  return english >= 2 && english > french
}

// The first rule the reply breaks, or null when it may be sent.
export function checkReply(
  reply: string,
  rules: GuardRules,
): GuardReason | null {
  if (reply.length > MAX_REPLY_LENGTH) return 'too_long'
  if (mentionsUnknownPrice(reply, rules.services)) return 'unknown_price'
  if (hasForeignContact(reply, rules)) return 'contact'
  if (promisesATime(reply)) return 'time_promise'
  if (looksEnglish(reply) && !rules.callerTexts.some(looksEnglish)) {
    return 'language'
  }
  return null
}
