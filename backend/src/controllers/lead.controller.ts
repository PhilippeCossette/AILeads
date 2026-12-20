import { Readable } from 'node:stream'
import type { ReadableStream as WebReadableStream } from 'node:stream/web'
import type { Request, Response } from 'express'
import type { LeadIdParams, LeadResponse } from '../contracts/lead.js'
import { currentOrg } from '../middleware/require-org.js'
import * as leadService from '../services/lead.service.js'
import * as twilioService from '../services/twilio.service.js'

export async function getLead(
  req: Request<LeadIdParams>,
  res: Response<LeadResponse>,
) {
  res.json(
    await leadService.getLeadForOrg(currentOrg(req).id, req.params.leadId),
  )
}

// Streams the MP3 from Twilio. The browser never sees Twilio's URL or keys.
export async function getVoicemail(req: Request<LeadIdParams>, res: Response) {
  const sid = await leadService.getVoicemailSid(
    currentOrg(req).id,
    req.params.leadId,
  )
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
