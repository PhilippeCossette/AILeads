import { normalizeText } from './text.js'

// Danger words that trigger the 911 warning. Checked in code, before the AI, so
// the warning never depends on the model. Written without accents (input is
// normalized). Matching a whole word or phrase: « feuille » is not « feu ».
// Bare « gaz » is left out on purpose: « chauffe-eau au gaz » is a normal job.
const DANGER_TERMS = [
  // French
  'feu',
  'en feu',
  'incendie',
  'flamme',
  'flammes',
  'etincelle',
  'etincelles',
  'fumee',
  'boucane',
  'odeur de gaz',
  'fuite de gaz',
  'sent le gaz',
  'monoxyde',
  'choc electrique',
  'electrocute',
  'electrocutee',
  'electrocution',
  'blesse',
  'blessee',
  'blesses',
  'blessees',
  'saigne',
  'sang',
  'explosion',
  // English
  'fire',
  'spark',
  'sparks',
  'smoke',
  'gas leak',
  'smell gas',
  'smells like gas',
  'carbon monoxide',
  'electric shock',
  'electrocuted',
  'injured',
  'bleeding',
]

const DANGER_PATTERN = new RegExp(
  `\\b(?:${DANGER_TERMS.map((t) => t.replaceAll(' ', '\\s+')).join('|')})\\b`,
)

export function mentionsDanger(text: string): boolean {
  return DANGER_PATTERN.test(normalizeText(text))
}
