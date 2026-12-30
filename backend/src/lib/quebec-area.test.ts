import { describe, expect, it } from 'vitest'
import { isQuebecCity } from './quebec-area.js'

describe('isQuebecCity', () => {
  it('knows real cities, whatever the accents, hyphens or abbreviations', () => {
    for (const name of [
      'Laval',
      'montreal',
      'Trois-Rivières',
      'St-Jérôme',
      'Ste-Thérèse',
      'Ville de Québec',
      "L'Assomption",
      'Kahnawake',
    ]) {
      expect(isQuebecCity(name), name).toBe(true)
    }
  })
  it('refuses places that do not exist in Quebec', () => {
    for (const name of ['Olival', 'Poudlard', 'Toronto', '']) {
      expect(isQuebecCity(name), name).toBe(false)
    }
  })
})
