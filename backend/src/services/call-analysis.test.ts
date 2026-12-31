import { afterEach, describe, expect, it, vi } from 'vitest'
import type { BusinessProfile } from './business-profile.js'

const parse = vi.fn()
vi.mock('@anthropic-ai/sdk', () => ({
  default: class {
    messages = { parse }
  },
}))
const { analyzeTranscript } = await import('./call-analysis.service.js')

const profile: BusinessProfile = {
  trade: 'Plombier',
  description: null,
  website: null,
  serviceCities: ['Laval'],
  acceptsEmergencies: false,
  services: [
    {
      id: 'svc_heater',
      name: 'Chauffe-eau',
      offered: true,
      priceMin: null,
      priceMax: null,
      priceUnit: null,
      note: null,
    },
  ],
  faqs: [],
}
const business = {
  localNow: '2026-12-29T14:05',
  timezone: 'America/Toronto',
  profile,
}
const output = {
  callerName: ' Marie ',
  address: 'Laval',
  city: 'Laval',
  jobDescription: '',
  callbackFrom: '2026-12-30T08:00',
  callbackUntil: '2026-12-30T12:00',
  callbackNote: null,
  urgency: 'today',
  serviceRef: 's1',
  serviceMatch: 'offered',
}
const answer = (changes: Partial<Record<keyof typeof output, string | null>>) =>
  parse.mockResolvedValue({
    stop_reason: 'end_turn',
    parsed_output: { ...output, ...changes },
  })

describe('analyzeTranscript', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('returns the details, with empty ones as null and a date label', async () => {
    answer({})
    expect(await analyzeTranscript('Allô', business)).toEqual({
      callerName: 'Marie',
      address: 'Laval',
      jobDescription: null,
      callbackTime: 'mercredi 30 décembre, entre 8 h et 12 h',
      callbackFrom: new Date('2026-12-30T13:00:00.000Z'),
      callbackUntil: new Date('2026-12-30T17:00:00.000Z'),
      urgency: 'today',
      serviceId: 'svc_heater',
      fitIssue: null,
    })
  })
  it('drops an area that is not in a real city', async () => {
    answer({ address: 'Olival', city: null })
    expect(await analyzeTranscript('x', business)).toMatchObject({
      address: null,
    })
    answer({ address: 'Olival', city: 'Olival' })
    expect(await analyzeTranscript('x', business)).toMatchObject({
      address: null,
    })
  })
  it('drops a callback time that is already past', async () => {
    answer({ callbackFrom: null, callbackUntil: '2026-12-29T10:00' })
    expect(await analyzeTranscript('x', business)).toMatchObject({
      callbackTime: null,
      callbackUntil: null,
    })
  })
  it('flags a city outside his area', async () => {
    answer({ address: 'Longueuil', city: 'Longueuil' })
    expect(await analyzeTranscript('x', business)).toMatchObject({
      fitIssue: 'outside_area',
    })
  })
  it('gives the model the date, a calendar and the profile', async () => {
    answer({})
    await analyzeTranscript('x', business)
    const content = parse.mock.lastCall?.[0].messages[0].content
    expect(content).toContain(business.localNow)
    expect(content).toContain('mercredi 2026-12-30')
    expect(content).toContain('Trade: Plombier')
    expect(content).toContain('s1: Chauffe-eau')
  })
  it('is null on a refusal or an API error', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    parse.mockResolvedValue({ stop_reason: 'refusal', parsed_output: null })
    expect(await analyzeTranscript('x', business)).toBeNull()
    parse.mockRejectedValue(new Error('down'))
    expect(await analyzeTranscript('x', business)).toBeNull()
  })
})
