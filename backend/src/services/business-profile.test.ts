import { describe, expect, it } from 'vitest'
import {
  fitIssueFor,
  isProfileEmpty,
  mentionsUnknownPrice,
  priceLabel,
  profileBlock,
  serviceIdForRef,
} from './business-profile.js'
import type { BusinessProfile, ProfileService } from './business-profile.js'

const heater: ProfileService = {
  id: 'svc_heater',
  name: 'Remplacement de chauffe-eau',
  offered: true,
  priceMin: 150,
  priceMax: 250,
  priceUnit: 'job',
  note: 'matériel en plus',
}
const roof: ProfileService = {
  id: 'svc_roof',
  name: 'Toiture',
  offered: false,
  priceMin: null,
  priceMax: null,
  priceUnit: null,
  note: null,
}
const profile: BusinessProfile = {
  trade: 'Plombier',
  description: null,
  website: null,
  serviceCities: ['Laval', 'Montréal'],
  acceptsEmergencies: true,
  services: [heater, roof],
  faqs: [{ question: 'Estimation gratuite?', answer: 'Oui, au téléphone.' }],
}

describe('priceLabel', () => {
  it('writes a range, a fixed price and thousands', () => {
    expect(priceLabel(heater)).toBe('entre 150 $ et 250 $ pour le travail')
    expect(
      priceLabel({ ...heater, priceMin: 75, priceMax: 75, priceUnit: 'visit' }),
    ).toBe('75 $ par visite')
    expect(
      priceLabel({
        ...heater,
        priceMin: 1500,
        priceMax: 1500,
        priceUnit: null,
      }),
    ).toBe('1 500 $')
    expect(priceLabel(roof)).toBeNull()
  })
})

describe('profileBlock', () => {
  it('lists what the owner entered, services by ref', () => {
    const block = profileBlock(profile)
    expect(block).toContain('Trade: Plombier')
    expect(block).toContain('Service area: Laval, Montréal')
    expect(block).toContain('Emergencies: handled')
    expect(block).toContain(
      's1: Remplacement de chauffe-eau (price: entre 150 $ et 250 $ pour le travail; matériel en plus)',
    )
    expect(block).toContain('s2: Toiture (NOT offered)')
    expect(block).toContain('Q: Estimation gratuite? A: Oui, au téléphone.')
    expect(block).not.toContain('About:')
  })

  it('says all of Quebec when no city was picked', () => {
    expect(profileBlock({ ...profile, serviceCities: [] })).toContain(
      'Service area: all of Quebec',
    )
  })
})

describe('serviceIdForRef', () => {
  it('maps the ref back to the id, and ignores unknown refs', () => {
    expect(serviceIdForRef(profile.services, 's2')).toBe('svc_roof')
    expect(serviceIdForRef(profile.services, 's9')).toBeNull()
    expect(serviceIdForRef(profile.services, 'chauffe-eau')).toBeNull()
    expect(serviceIdForRef(profile.services, null)).toBeNull()
  })
})

describe('isProfileEmpty', () => {
  it('is empty only when nothing was entered', () => {
    expect(isProfileEmpty(profile)).toBe(false)
    expect(
      isProfileEmpty({
        trade: null,
        description: null,
        website: null,
        serviceCities: [],
        acceptsEmergencies: false,
        services: [],
        faqs: [],
      }),
    ).toBe(true)
  })
})

describe('fitIssueFor', () => {
  const cities = ['Laval', 'Montréal']
  it('flags a known city outside his list', () => {
    expect(
      fitIssueFor({
        city: 'Longueuil',
        serviceCities: cities,
        serviceMatch: null,
      }),
    ).toBe('outside_area')
  })
  it('accepts his cities, any city when the list is empty, and unknown places', () => {
    for (const [city, list] of [
      ['laval', cities],
      ['Longueuil', []],
      ['Poudlard', cities],
      [null, cities],
    ] as const) {
      expect(
        fitIssueFor({
          city,
          serviceCities: [...list],
          serviceMatch: 'offered',
        }),
      ).toBeNull()
    }
  })
  it('flags a service he does not offer, after the area', () => {
    expect(
      fitIssueFor({
        city: 'Laval',
        serviceCities: cities,
        serviceMatch: 'not_offered',
      }),
    ).toBe('service_not_offered')
    expect(
      fitIssueFor({
        city: 'Gatineau',
        serviceCities: cities,
        serviceMatch: 'not_offered',
      }),
    ).toBe('outside_area')
    expect(
      fitIssueFor({
        city: 'Laval',
        serviceCities: cities,
        serviceMatch: 'unclear',
      }),
    ).toBeNull()
  })
})

describe('mentionsUnknownPrice', () => {
  it('accepts his own prices, in any format', () => {
    for (const reply of [
      'C’est entre 150 $ et 250 $, à confirmer.',
      'Environ 150$ à 250$.',
      'De 150,00 $ à 250 dollars.',
      'Aucun prix ici, seulement le 15 janvier.',
    ]) {
      expect(mentionsUnknownPrice(reply, profile.services), reply).toBe(false)
    }
  })
  it('catches an invented amount', () => {
    for (const reply of [
      'Ça coûte 300 $.',
      'Comptez $ 99.',
      'Environ 1 200 $.',
    ]) {
      expect(mentionsUnknownPrice(reply, profile.services), reply).toBe(true)
    }
  })
  it('allows no price at all when none was entered', () => {
    expect(mentionsUnknownPrice('Ça coûte 150 $.', [roof])).toBe(true)
  })
})
