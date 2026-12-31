import { afterEach, describe, expect, it, vi } from 'vitest'

const parse = vi.fn()
vi.mock('@anthropic-ai/sdk', () => ({
  default: class {
    messages = { parse }
  },
}))
const { analyzeTranscript } = await import('./call-analysis.service.js')

const NOW = '2026-12-29T14:05'
const output = {
  callerName: ' Marie ',
  address: 'Laval',
  city: 'Laval',
  jobDescription: '',
  callbackTime: 'demain matin',
  callbackUntil: '2026-12-30T12:00',
  urgent: true,
}
const answer = (
  changes: Partial<Record<keyof typeof output, string | boolean | null>>,
) =>
  parse.mockResolvedValue({
    stop_reason: 'end_turn',
    parsed_output: { ...output, ...changes },
  })

describe('analyzeTranscript', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('returns the details, with empty ones as null', async () => {
    answer({})
    expect(await analyzeTranscript('Allô', NOW)).toEqual({
      callerName: 'Marie',
      address: 'Laval',
      jobDescription: null,
      callbackTime: 'demain matin',
      urgent: true,
    })
  })
  it('drops an area that is not in a real city', async () => {
    answer({ address: 'Olival', city: null })
    expect(await analyzeTranscript('x', NOW)).toMatchObject({ address: null })
    answer({ address: 'Olival', city: 'Olival' })
    expect(await analyzeTranscript('x', NOW)).toMatchObject({ address: null })
  })
  it('drops a callback time that is already past', async () => {
    answer({ callbackUntil: '2026-12-29T10:00' })
    expect(await analyzeTranscript('x', NOW)).toMatchObject({
      callbackTime: null,
    })
  })
  it('gives the model the date and a calendar', async () => {
    answer({})
    await analyzeTranscript('x', NOW)
    const content = parse.mock.lastCall?.[0].messages[0].content
    expect(content).toContain(NOW)
    expect(content).toContain('mercredi 2026-12-30')
  })
  it('is null on a refusal or an API error', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    parse.mockResolvedValue({ stop_reason: 'refusal', parsed_output: null })
    expect(await analyzeTranscript('x', NOW)).toBeNull()
    parse.mockRejectedValue(new Error('down'))
    expect(await analyzeTranscript('x', NOW)).toBeNull()
  })
})
