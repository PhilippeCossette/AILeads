import { describe, expect, it } from 'vitest'
import {
  checkedHours,
  cleanDraft,
  isPriceOnPages,
  siteDomain,
} from './business-draft.js'
import type { ModelDraft } from './business-draft.js'

const empty: ModelDraft = {
  trade: null,
  description: null,
  serviceCities: [],
  acceptsEmergencies: null,
  services: [],
  faqs: [],
  hours: null,
}
const service = (overrides: Partial<ModelDraft['services'][number]>) => ({
  name: 'Réparation de fuite',
  priceMin: null,
  priceMax: null,
  priceUnit: null,
  note: null,
  ...overrides,
})

describe('siteDomain', () => {
  it('keeps the host, without www', () => {
    expect(siteDomain('https://www.plomberie.ca/services?a=1')).toBe(
      'plomberie.ca',
    )
    expect(siteDomain('https://reno.example.com/')).toBe('reno.example.com')
  })
})

describe('isPriceOnPages', () => {
  it('finds the amount however the site groups the digits', () => {
    for (const page of [
      '1200 $',
      '1 200 $',
      '1\u00a0200$',
      '1,200 $',
      '1.200 $',
    ]) {
      expect(isPriceOnPages(1200, [page])).toBe(true)
    }
  })

  it('does not match inside another number', () => {
    expect(isPriceOnPages(200, ['11200 $', 'tél. 4502001234'])).toBe(false)
    expect(isPriceOnPages(150, ['Réparation : 150 $'])).toBe(true)
  })
})

describe('cleanDraft', () => {
  const pages = [
    'Réparation de fuite : entre 150 $ et 250 $. Chauffe-eau 1 200 $.',
  ]

  it('keeps a price only when the site writes it', () => {
    const result = cleanDraft(
      {
        ...empty,
        services: [
          service({ priceMin: 150, priceMax: 250, priceUnit: 'job' }),
          service({ name: 'Chauffe-eau', priceMin: 1200, priceMax: 1200 }),
          service({
            name: 'Débouchage',
            priceMin: 99,
            priceMax: 99,
            priceUnit: 'job',
          }),
        ],
      },
      pages,
    )
    expect(result.services).toEqual([
      {
        name: 'Réparation de fuite',
        priceMin: 150,
        priceMax: 250,
        priceUnit: 'job',
        note: null,
      },
      {
        name: 'Chauffe-eau',
        priceMin: 1200,
        priceMax: 1200,
        priceUnit: null,
        note: null,
      },
      {
        name: 'Débouchage',
        priceMin: null,
        priceMax: null,
        priceUnit: null,
        note: null,
      },
    ])
  })

  it('drops a price range in the wrong order, and duplicates', () => {
    const result = cleanDraft(
      {
        ...empty,
        services: [
          service({ priceMin: 250, priceMax: 150 }),
          service({ name: ' réparation  de fuite ' }),
        ],
      },
      pages,
    )
    expect(result.services).toEqual([
      {
        name: 'Réparation de fuite',
        priceMin: null,
        priceMax: null,
        priceUnit: null,
        note: null,
      },
    ])
  })

  it('keeps only real Quebec cities, by their official name', () => {
    const result = cleanDraft(
      { ...empty, serviceCities: ['laval', 'Rive-Sud', 'st jerome', 'Laval'] },
      [],
    )
    expect(result.serviceCities).toEqual(['Laval', 'Saint-Jérôme'])
  })

  it('trims texts, cuts them to the profile limits and drops empty ones', () => {
    const result = cleanDraft(
      {
        ...empty,
        trade: '  ',
        description: 'x'.repeat(400),
        faqs: [
          { question: 'Garantie ?', answer: ' Un an. ' },
          { question: 'Vide ?', answer: '' },
        ],
      },
      [],
    )
    expect(result.trade).toBeNull()
    expect(result.description).toHaveLength(300)
    expect(result.faqs).toEqual([{ question: 'Garantie ?', answer: 'Un an.' }])
  })

  it('stops at the profile limits', () => {
    const many = Array.from({ length: 40 }, (_, i) =>
      service({ name: `S${i}` }),
    )
    expect(cleanDraft({ ...empty, services: many }, []).services).toHaveLength(
      30,
    )
  })
})

describe('checkedHours', () => {
  it('keeps valid ranges, pads the hour and sorts by day', () => {
    expect(
      checkedHours([
        { dayOfWeek: 6, opensAt: '9:00', closesAt: '12:00' },
        { dayOfWeek: 1, opensAt: '08:00', closesAt: '17:00' },
      ]),
    ).toEqual([
      { dayOfWeek: 1, opensAt: '08:00', closesAt: '17:00' },
      { dayOfWeek: 6, opensAt: '09:00', closesAt: '12:00' },
    ])
  })

  it('drops bad days, bad times, reversed ranges and a second range', () => {
    expect(
      checkedHours([
        { dayOfWeek: 0, opensAt: '08:00', closesAt: '17:00' },
        { dayOfWeek: 2, opensAt: '8h', closesAt: '17h' },
        { dayOfWeek: 3, opensAt: '17:00', closesAt: '08:00' },
        { dayOfWeek: 4, opensAt: '08:00', closesAt: '12:00' },
        { dayOfWeek: 4, opensAt: '13:00', closesAt: '17:00' },
      ]),
    ).toEqual([{ dayOfWeek: 4, opensAt: '08:00', closesAt: '12:00' }])
  })

  it('is null when nothing usable is left', () => {
    expect(checkedHours(null)).toBeNull()
    expect(checkedHours([])).toBeNull()
    expect(
      checkedHours([{ dayOfWeek: 9, opensAt: '08:00', closesAt: '17:00' }]),
    ).toBeNull()
  })
})
