import { afterEach, describe, expect, it, vi } from 'vitest'

const parse = vi.fn()
vi.mock('@anthropic-ai/sdk', () => ({
  default: class {
    messages = { parse }
  },
}))
const { analyzeTranscript } = await import('./call-analysis.service.js')

const output = {
  callerName: ' Marie ',
  address: '',
  jobDescription: 'fuite',
  callbackTime: null,
  urgent: true,
  clearlyNotCustomer: false,
}

describe('analyzeTranscript', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('returns the details, with empty ones as null', async () => {
    parse.mockResolvedValue({ stop_reason: 'end_turn', parsed_output: output })
    const result = await analyzeTranscript('voicemail', 'Allô', 'mardi 14 h')
    expect(result).toMatchObject({ callerName: 'Marie', address: null })
  })
  it('is null on a refusal or an API error', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    parse.mockResolvedValue({ stop_reason: 'refusal', parsed_output: null })
    expect(await analyzeTranscript('voicemail', 'x', 'y')).toBeNull()
    parse.mockRejectedValue(new Error('down'))
    expect(await analyzeTranscript('conversation', 'x', 'y')).toBeNull()
  })
})
