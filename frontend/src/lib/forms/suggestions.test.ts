import type { BusinessProfileDraft } from 'backend/src/contracts/business'
import { describe, expect, it } from 'vitest'
import { emptyServiceRow } from './business'
import {
  countSuggestions,
  suggestedCities,
  sameHours,
  suggestedHours,
  suggestedServiceRow,
  withSuggestedFaqs,
  withSuggestedServices,
} from './suggestions'

const draft: BusinessProfileDraft = {
  trade: 'Plombier',
  description: 'Plomberie résidentielle depuis 2012.',
  serviceCities: ['Laval', 'Montréal'],
  acceptsEmergencies: true,
  services: [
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
      note: 'Pièces en sus',
    },
    {
      name: 'Débouchage',
      priceMin: null,
      priceMax: null,
      priceUnit: null,
      note: null,
    },
  ],
  faqs: [
    { question: 'Garantie ?', answer: 'Un an.' },
    { question: 'Paiement ?', answer: 'Interac ou comptant.' },
  ],
  hours: [
    { dayOfWeek: 1, opensAt: '08:00', closesAt: '17:00' },
    { dayOfWeek: 6, opensAt: '09:00', closesAt: '12:00' },
  ],
  sources: ['https://plomberie.ca/'],
}

describe('suggestedServiceRow', () => {
  it('turns prices into the form kinds, marked as a suggestion', () => {
    const [range, fixed, none] = draft.services.map(suggestedServiceRow)
    expect(range).toMatchObject({
      priceKind: 'range',
      priceMin: '150',
      priceMax: '250',
      priceUnit: 'job',
      suggested: true,
    })
    expect(fixed).toMatchObject({
      priceKind: 'fixed',
      priceMin: '1200',
      priceUnit: 'job',
      note: 'Pièces en sus',
    })
    expect(none).toMatchObject({
      priceKind: 'none',
      priceMin: '',
      priceMax: '',
    })
  })
})

describe('withSuggestedServices', () => {
  it('keeps his rows and adds only the services he does not have', () => {
    const mine = { ...emptyServiceRow(), name: ' chauffe-eau ' }
    const rows = withSuggestedServices([mine], draft.services)
    expect(rows.map((row) => row.name)).toEqual([
      ' chauffe-eau ',
      'Réparation de fuite',
      'Débouchage',
    ])
    expect(rows[0]).toBe(mine)
  })

  it('stops at the 30-service limit', () => {
    const full = Array.from({ length: 29 }, (_, i) => ({
      ...emptyServiceRow(),
      name: `S${i}`,
    }))
    expect(withSuggestedServices(full, draft.services)).toHaveLength(30)
  })
})

describe('withSuggestedFaqs', () => {
  it('adds only new questions', () => {
    const rows = withSuggestedFaqs(
      [{ question: 'garantie ?', answer: '2 ans' }],
      draft.faqs,
    )
    expect(rows).toEqual([
      { question: 'garantie ?', answer: '2 ans' },
      {
        question: 'Paiement ?',
        answer: 'Interac ou comptant.',
        suggested: true,
      },
    ])
  })
})

describe('suggestedCities', () => {
  it('only the cities he does not have yet', () => {
    expect(suggestedCities(['Laval'], draft.serviceCities)).toEqual([
      'Montréal',
    ])
  })
})

describe('countSuggestions', () => {
  const empty = {
    org: {
      trade: null,
      description: null,
      serviceCities: [],
      acceptsEmergencies: false,
      hours: [],
    },
    services: [],
    faqs: [],
  }

  it('counts every suggestion for an empty profile', () => {
    // trade + description + 2 cities + emergencies + hours + 3 services +
    // 2 questions
    expect(countSuggestions(draft, empty)).toBe(11)
  })

  it('is 0 when the site adds nothing he has not already saved', () => {
    expect(
      countSuggestions(draft, {
        org: {
          trade: 'Plombier',
          description: 'Autre',
          serviceCities: ['Laval', 'Montréal'],
          acceptsEmergencies: true,
          hours: [...draft.hours!].reverse(),
        },
        services: draft.services,
        faqs: draft.faqs,
      }),
    ).toBe(0)
  })
})

describe('suggestedHours', () => {
  const saved = [{ dayOfWeek: 1, opensAt: '08:00', closesAt: '17:00' }]

  it('offers the site hours only when they differ from his', () => {
    expect(suggestedHours(draft.hours, saved)).toBe(draft.hours)
    expect(suggestedHours(saved, [...saved])).toBeNull()
    expect(suggestedHours(null, saved)).toBeNull()
  })

  it('compares days whatever the order', () => {
    const week = [
      { dayOfWeek: 2, opensAt: '08:00', closesAt: '17:00' },
      { dayOfWeek: 1, opensAt: '08:00', closesAt: '17:00' },
    ]
    expect(sameHours(week, [...week].reverse())).toBe(true)
    expect(sameHours(week, week.slice(1))).toBe(false)
  })
})
