import { afterEach, describe, expect, it, vi } from 'vitest'
import { toTranscript, transcribeRecording } from './transcription.service.js'
import * as twilioService from './twilio.service.js'

vi.mock('./twilio.service.js')

const channel = (transcript: string) => ({ alternatives: [{ transcript }] })

describe('toTranscript', () => {
  it('reads a voicemail', () => {
    expect(
      toTranscript({
        results: { channels: [channel('Allô')], utterances: [] },
      }),
    ).toBe('Allô')
  })
  it('is null for silence', () => {
    expect(
      toTranscript({ results: { channels: [channel(' ')], utterances: [] } }),
    ).toBeNull()
  })
  it('puts both speakers in the order they talked', () => {
    expect(
      toTranscript({
        results: {
          channels: [channel(''), channel('')],
          utterances: [
            { start: 2, channel: 0, transcript: 'Une fuite' },
            { start: 1, channel: 1, transcript: 'Oui allô' },
          ],
        },
      }),
    ).toBe('Vous : Oui allô\nClient : Une fuite')
  })
})

describe('transcribeRecording', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })
  const mockProvider = (response: Response) => {
    vi.mocked(twilioService.fetchRecordingAudio).mockResolvedValue(
      new Response('mp3'),
    )
    const fetchMock = vi.fn().mockResolvedValue(response)
    vi.stubGlobal('fetch', fetchMock)
    return fetchMock
  }

  it('asks for Canadian French and opts out of model training', async () => {
    const fetchMock = mockProvider(
      Response.json({ results: { channels: [channel('Allô')] } }),
    )
    expect(await transcribeRecording('RE1', { stereo: false })).toBe('Allô')
    const url = String(fetchMock.mock.calls[0]?.[0])
    expect(url).toContain('language=fr-CA')
    expect(url).toContain('mip_opt_out=true')
  })
  it('is null when the provider fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    mockProvider(new Response('no', { status: 500 }))
    expect(await transcribeRecording('RE1', { stereo: true })).toBeNull()
  })
})
