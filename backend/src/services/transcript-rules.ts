// Voicemail transcripts: the words the transcription should expect, and the
// checks code makes on Claude's cleanup. Pure: no I/O, unit-tested directly.

// Twilio's limits for <Transcription hints>.
const MAX_HINTS = 500
const MAX_HINT_LENGTH = 100

export type HintSource = {
  businessName: string
  ownerFirstName: string | null
  trade: string | null
  services: { name: string }[]
  serviceCities: string[]
}

// The business's own words first (they matter most), then the common ones.
// Comma-separated, as Twilio expects; a comma inside a phrase would split it.
export function transcriptionHints(source: HintSource, common: string): string {
  const phrases = [
    source.businessName,
    source.ownerFirstName,
    source.trade,
    ...source.services.map((service) => service.name),
    ...source.serviceCities,
    ...common.split(','),
  ]
  const seen = new Set<string>()
  const hints: string[] = []
  for (const phrase of phrases) {
    const hint = phrase?.replace(/[,\s]+/g, ' ').trim()
    if (!hint || hint.length > MAX_HINT_LENGTH) continue
    const key = hint.toLocaleLowerCase('fr-CA')
    if (seen.has(key)) continue
    seen.add(key)
    hints.push(hint)
    if (hints.length === MAX_HINTS) break
  }
  return hints.join(', ')
}

// Lower-case words, without punctuation: « Chauffe-eau, » → chauffe, eau.
export function words(text: string): string[] {
  return text
    .toLocaleLowerCase('fr-CA')
    .normalize('NFC')
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
}

// A cleanup fixes misheard words; it never adds, drops or rewrites content.
// Word count within bounds, and at least half of its words already in the
// original (accents aside: the machine often writes « a » for « à »).
export function isFaithfulCleanup(raw: string, clean: string): boolean {
  const withoutAccents = (word: string) =>
    word.normalize('NFD').replace(/\p{M}/gu, '')
  const before = words(raw).map(withoutAccents)
  const after = words(clean).map(withoutAccents)
  if (after.length === 0) return false
  if (after.length > before.length * 1.2 + 3) return false
  if (after.length < before.length * 0.7) return false
  const known = new Set(before)
  const kept = after.filter((word) => known.has(word)).length
  return kept / after.length >= 0.5
}

// Word error rate: the edits (substitutions, insertions, deletions) needed to
// turn the hypothesis into the reference, per word of the reference.
export function wordErrorRate(reference: string, hypothesis: string): number {
  const ref = words(reference)
  const hyp = words(hypothesis)
  if (ref.length === 0) return hyp.length === 0 ? 0 : 1
  let previous = Array.from({ length: hyp.length + 1 }, (_, j) => j)
  for (let i = 1; i <= ref.length; i++) {
    const current = [i]
    for (let j = 1; j <= hyp.length; j++) {
      const substitution =
        (previous[j - 1] ?? 0) + (ref[i - 1] === hyp[j - 1] ? 0 : 1)
      const deletion = (previous[j] ?? 0) + 1
      const insertion = (current[j - 1] ?? 0) + 1
      current.push(Math.min(substitution, deletion, insertion))
    }
    previous = current
  }
  return (previous[hyp.length] ?? 0) / ref.length
}
