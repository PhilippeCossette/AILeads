import { normalizeText } from './text.js'

// The whole message must be one of these words (CASL opt-out). A sentence like
// « arrêtez de m'appeler » is not an opt-out; it goes to the AI.
const OPT_OUT_KEYWORDS = new Set([
  'arret',
  'stop',
  'stopall',
  'unsubscribe',
  'desabonner',
  'fin',
  'cancel',
  'end',
  'quit',
])

export function isOptOutMessage(body: string): boolean {
  const word = normalizeText(body)
    .trim()
    .replace(/[.!?\s]+$/u, '')
  return OPT_OUT_KEYWORDS.has(word)
}
