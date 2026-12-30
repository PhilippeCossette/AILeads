import { Readable } from 'node:stream'
import type { ReadableStream as WebReadableStream } from 'node:stream/web'
import type { Response } from 'express'
import * as twilioService from '../services/twilio.service.js'

// Streams the MP3 from Twilio. The browser never sees Twilio's URL or keys.
export async function streamRecording(sid: string, res: Response) {
  const audio = await twilioService.fetchRecordingAudio(sid)
  res.set({
    'Content-Type': 'audio/mpeg',
    'Cache-Control': 'private, no-store',
    // helmet defaults to same-origin; the app (another port/subdomain of the
    // same site) plays this in an <audio> element.
    'Cross-Origin-Resource-Policy': 'same-site',
  })
  const length = audio.headers.get('content-length')
  if (length) res.set('Content-Length', length)
  if (!audio.body) {
    res.end()
    return
  }
  Readable.fromWeb(audio.body as WebReadableStream<Uint8Array>).pipe(res)
}
