import { QUEBEC_CITIES } from './quebec-cities.js'
import { normalizeText } from './text.js'

// « Ville de St-Jérôme », « saint jerome » → "saint jerome"
function cityKey(name: string): string {
  return normalizeText(name)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/^ville de /, '')
    .replace(/\bst\b/g, 'saint')
    .replace(/\bste\b/g, 'sainte')
}

// key → official spelling
const CITIES = new Map(QUEBEC_CITIES.map((name) => [cityKey(name), name]))

export function isQuebecCity(name: string): boolean {
  return CITIES.has(cityKey(name))
}

// « st jerome » → « Saint-Jérôme ». Null when it isn't a Quebec place.
export function officialCityName(name: string): string | null {
  return CITIES.get(cityKey(name)) ?? null
}

// For the city picker: names starting with the search first, then names
// with a word starting with it. Accents and case don't matter.
export function searchCities(query: string, limit: number): string[] {
  const key = cityKey(query)
  if (!key) return []
  const starts: string[] = []
  const words: string[] = []
  for (const [cityKeyValue, name] of CITIES) {
    if (cityKeyValue.startsWith(key)) starts.push(name)
    else if (cityKeyValue.includes(` ${key}`)) words.push(name)
  }
  const byName = (a: string, b: string) => a.localeCompare(b, 'fr')
  return [...starts.sort(byName), ...words.sort(byName)].slice(0, limit)
}
