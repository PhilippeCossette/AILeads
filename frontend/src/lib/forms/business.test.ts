import { describe, expect, it } from 'vitest'
import {
  emptyServiceRow,
  parsePrice,
  profileFormSchema,
  servicesFormSchema,
  toFaqsInput,
  toProfileFormValues,
  toProfileInput,
  toServiceRows,
  toServicesInput,
} from './business'

const service = {
  id: '6f1c1b6e-8f3e-4a43-9a1e-0f3b2c4d5e6f',
  name: 'Fuite',
  offered: true,
  priceMin: 150,
  priceMax: 250,
  priceUnit: 'job' as const,
  note: null,
}

describe('business profile form', () => {
  it('sends empty fields as null', () => {
    const values = toProfileFormValues({
      trade: null,
      website: null,
      description: null,
      timezone: 'America/Halifax',
    })
    expect(values.timezone).toBe('America/Halifax')
    expect(toProfileInput({ ...values, trade: ' Plombier ' })).toEqual({
      trade: 'Plombier',
      website: null,
      description: null,
      timezone: 'America/Halifax',
    })
  })

  it('an unknown time zone falls back to Eastern', () => {
    expect(
      toProfileFormValues({
        trade: null,
        website: null,
        description: null,
        timezone: 'Europe/Paris',
      }).timezone,
    ).toBe('America/Toronto')
  })

  it('accepts a site without https, refuses one without a dot', () => {
    const base = toProfileFormValues({
      trade: null,
      website: null,
      description: null,
      timezone: 'America/Toronto',
    })
    for (const website of [
      'monsite.ca',
      'https://www.monsite.ca/contact',
      '',
    ]) {
      expect(profileFormSchema.safeParse({ ...base, website }).success).toBe(
        true,
      )
    }
    expect(
      profileFormSchema.safeParse({ ...base, website: 'monsite' }).success,
    ).toBe(false)
  })
})

describe('services form', () => {
  it('reads prices in whole dollars', () => {
    expect(parsePrice('1 500 $')).toBe(1500)
    expect(parsePrice('75')).toBe(75)
    expect(parsePrice('12,50')).toBeNull()
    expect(parsePrice('')).toBeNull()
    expect(parsePrice('200000')).toBeNull()
  })

  it('leaves out AI suggestions not accepted yet', () => {
    const rows = [
      { ...emptyServiceRow(), name: 'Gardé' },
      { ...emptyServiceRow(), name: 'Suggéré', suggested: true },
    ]
    expect(
      toServicesInput({ services: rows }).services.map((s) => s.name),
    ).toEqual(['Gardé'])
  })

  it('round-trips a range and keeps the id', () => {
    const rows = toServiceRows([service])
    expect(rows[0]?.priceKind).toBe('range')
    expect(toServicesInput({ services: rows })).toEqual({
      services: [service],
    })
  })

  it('a fixed price sends the same min and max; no price sends no unit', () => {
    expect(
      toServicesInput({
        services: [
          {
            ...emptyServiceRow(),
            name: 'Visite',
            priceKind: 'fixed',
            priceMin: '75',
            priceUnit: 'visit',
          },
          {
            ...emptyServiceRow(),
            name: 'Toiture',
            offered: false,
            priceKind: 'fixed',
            priceMin: '75',
          },
        ],
      }).services,
    ).toEqual([
      {
        name: 'Visite',
        offered: true,
        priceMin: 75,
        priceMax: 75,
        priceUnit: 'visit',
        note: null,
      },
      {
        name: 'Toiture',
        offered: false,
        priceMin: null,
        priceMax: null,
        priceUnit: null,
        note: null,
      },
    ])
  })

  it('refuses a range in the wrong order and a missing price', () => {
    const result = servicesFormSchema.safeParse({
      services: [
        {
          ...emptyServiceRow(),
          name: 'A',
          priceKind: 'range',
          priceMin: '300',
          priceMax: '200',
        },
        { ...emptyServiceRow(), name: 'B', priceKind: 'fixed', priceMin: '' },
      ],
    })
    expect(result.error?.issues.map((issue) => issue.path.join('.'))).toEqual([
      'services.0.priceMax',
      'services.1.priceMin',
    ])
  })
})

describe('faqs form', () => {
  it('trims the answers', () => {
    expect(
      toFaqsInput({ faqs: [{ question: ' Garantie ? ', answer: ' 1 an ' }] }),
    ).toEqual({ faqs: [{ question: 'Garantie ?', answer: '1 an' }] })
  })

  it('leaves out AI suggestions not accepted yet', () => {
    expect(
      toFaqsInput({
        faqs: [
          { question: 'Garantie ?', answer: '1 an', suggested: false },
          { question: 'Paiement ?', answer: 'Interac', suggested: true },
        ],
      }),
    ).toEqual({ faqs: [{ question: 'Garantie ?', answer: '1 an' }] })
  })
})
