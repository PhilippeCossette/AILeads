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

const CITY_KEYS = new Set(QUEBEC_CITIES.map(cityKey))

export function isQuebecCity(name: string): boolean {
  return CITY_KEYS.has(cityKey(name))
}
