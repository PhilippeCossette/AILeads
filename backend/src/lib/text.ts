// Lowercase and strip accents so « Étincelles » and « etincelles » compare equal.
export function normalizeText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}
