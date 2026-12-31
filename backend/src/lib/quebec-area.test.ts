import { describe, expect, it } from 'vitest'
import { isQuebecCity, officialCityName, searchCities } from './quebec-area.js'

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

describe('officialCityName', () => {
  it('returns the official spelling', () => {
    expect(officialCityName('st jerome')).toBe('Saint-Jérôme')
    expect(officialCityName('MONTREAL')).toBe('Montréal')
    expect(officialCityName('Poudlard')).toBeNull()
  })
})

describe('searchCities', () => {
  it('puts names starting with the search first, accents ignored', () => {
    const found = searchCities('montre', 10)
    expect(found[0]).toBe('Montréal')
    expect(found).toContain('Montréal-Nord')
  })
  it('also finds a word inside the name', () => {
    expect(searchCities('jerome', 10)).toContain('Saint-Jérôme')
  })
  it('stops at the limit and ignores an empty search', () => {
    expect(searchCities('saint', 5)).toHaveLength(5)
    expect(searchCities('  ', 5)).toEqual([])
  })
})
