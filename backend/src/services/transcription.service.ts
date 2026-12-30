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
    utterances: z
      .array(
        z.object({
          start: z.number(),
          channel: z.number().int(),
          transcript: z.string(),
        }),
      )
      .default([]),
  }),
})
export type DeepgramResponse = z.infer<typeof responseSchema>

// Twilio puts the caller on the first channel and the handyman on the second.
export function toTranscript(response: DeepgramResponse): string | null {
  const { channels, utterances } = response.results
  const text =
    channels.length > 1
      ? [...utterances]
          .sort((a, b) => a.start - b.start)
          .map(
            (u) => `${u.channel === 0 ? 'Client' : 'Vous'} : ${u.transcript}`,
          )
          .join('\n')
      : (channels[0]?.alternatives[0]?.transcript ?? '')
  return text.trim() || null
}

// Returns null when there is nothing to read (no key, silence, provider
// error): the caller then gets the standard texts.
export async function transcribeRecording(
  recordingSid: string,
  { stereo }: { stereo: boolean },
): Promise<string | null> {
  if (!env.DEEPGRAM_API_KEY) {
    console.warn('DEEPGRAM_API_KEY is not set: recording not transcribed')
    return null
  }
  try {
    const audio = await twilioService.fetchRecordingAudio(recordingSid, {
      stereo,
    })
    const params = new URLSearchParams({
      model: 'nova-3',
      language: 'fr-CA',
      smart_format: 'true',
      // Callers' voices are not used to train Deepgram's models.
      mip_opt_out: 'true',
      ...(stereo ? { multichannel: 'true', utterances: 'true' } : {}),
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
