import { afterEach, describe, expect, it, vi } from 'vitest'
import type { BusinessProfile } from './business-profile.js'

const parse = vi.fn()
vi.mock('@anthropic-ai/sdk', () => ({
  default: class {
    messages = { parse }
  },
}))
const { cleanTranscript } = await import('./transcript-cleanup.service.js')

const profile: BusinessProfile = {
  trade: 'Plombier',
  description: null,
  website: null,
  serviceCities: ['Blainville'],
  acceptsEmergencies: false,
  services: [],
  faqs: [],
}
const context = {
  businessName: 'Plomberie Gagnon',
  ownerFirstName: 'Gabrielle',
  profile,
}
const RAW = 'bonjour cest marie a blanc ville mon chauffe oh coule'
const answer = (text: string) =>
  parse.mockResolvedValueOnce({
    stop_reason: 'end_turn',
    parsed_output: { text },
  })

afterEach(() => {
  vi.resetAllMocks()
})

describe('cleanTranscript', () => {
  it('returns the corrected transcript', async () => {
    answer(" Bonjour, c'est Marie à Blainville. Mon chauffe-eau coule. ")
    expect(await cleanTranscript(RAW, context)).toBe(
      "Bonjour, c'est Marie à Blainville. Mon chauffe-eau coule.",
    )
  })

  it('gives the model the business and the transcript as data', async () => {
    answer(RAW)
    await cleanTranscript(RAW, context)
    const content = parse.mock.calls[0]?.[0].messages[0].content as string
    expect(content).toContain('Business name: Plomberie Gagnon')
    expect(content).toContain("Owner's first name: Gabrielle")
    expect(content).toContain('Blainville')
    expect(content).toContain(`<transcript>\n${RAW}\n</transcript>`)
  })

  it('keeps the raw transcript when the answer adds content', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    answer(
      'Résumé : la cliente Marie habite Blainville et son chauffe-eau coule depuis hier soir, elle veut une soumission rapide pour un remplacement complet.',
    )
    expect(await cleanTranscript(RAW, context)).toBeNull()
  })

  it('returns null on a refusal or an error', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    parse.mockResolvedValueOnce({ stop_reason: 'refusal', parsed_output: null })
    expect(await cleanTranscript(RAW, context)).toBeNull()
    parse.mockRejectedValueOnce(new Error('down'))
    expect(await cleanTranscript(RAW, context)).toBeNull()
  })
})
