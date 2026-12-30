// Voice to text (Deepgram). The only file that knows the provider.
import { z } from 'zod'
import { env } from '../lib/env.js'
import * as twilioService from './twilio.service.js'

const DEEPGRAM_URL = 'https://api.deepgram.com/v1/listen'
const TIMEOUT_MS = 60_000

const responseSchema = z.object({
  results: z.object({
    channels: z.array(
      z.object({ alternatives: z.array(z.object({ transcript: z.string() })) }),
    ),
  }),
})
export type DeepgramResponse = z.infer<typeof responseSchema>

export function toTranscript(response: DeepgramResponse): string | null {
  const text = response.results.channels[0]?.alternatives[0]?.transcript ?? ''
  return text.trim() || null
}

// Returns null when there is nothing to read (no key, silence, provider
// error): the caller then gets the standard texts.
export async function transcribeRecording(
  recordingSid: string,
): Promise<string | null> {
  if (!env.DEEPGRAM_API_KEY) {
    console.warn('DEEPGRAM_API_KEY is not set: recording not transcribed')
    return null
  }
  try {
    const audio = await twilioService.fetchRecordingAudio(recordingSid)
    const params = new URLSearchParams({
      model: 'nova-3',
      language: 'fr-CA',
      smart_format: 'true',
      // Callers' voices are not used to train Deepgram's models.
      mip_opt_out: 'true',
    })
    const res = await fetch(`${DEEPGRAM_URL}?${params}`, {
      method: 'POST',
      headers: {
        Authorization: `Token ${env.DEEPGRAM_API_KEY}`,
        'Content-Type': 'audio/mpeg',
      },
      body: await audio.arrayBuffer(),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (!res.ok) {
      console.error('Transcription failed', res.status)
      return null
    }
    return toTranscript(responseSchema.parse(await res.json()))
  } catch (err) {
    console.error('Transcription failed', err)
    return null
  }
}
