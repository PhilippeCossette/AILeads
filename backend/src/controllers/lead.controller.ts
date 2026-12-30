import { Readable } from 'node:stream'
import type { ReadableStream as WebReadableStream } from 'node:stream/web'
import type { Request, Response } from 'express'
import type {
  LeadCallParams,
  LeadIdParams,
  LeadListResponse,
  LeadResponse,
  LeadSummaryResponse,
  UpdateLeadInput,
} from '../contracts/lead.js'
import { leadListQuerySchema } from '../contracts/lead.js'
import { HttpError } from '../lib/http-error.js'
import { decodeLeadCursor } from '../lib/lead-cursor.js'
import { currentOrg } from '../middleware/require-org.js'
import * as leadService from '../services/lead.service.js'
import * as twilioService from '../services/twilio.service.js'

export async function listLeads(req: Request, res: Response<LeadListResponse>) {
  // Already validated by the route; parsed again only to get its type
  // (Express types req.query as strings). Same result, never throws here.
  const query = leadListQuerySchema.parse(req.query)
  const cursor = query.cursor ? decodeLeadCursor(query.cursor) : null
  if (query.cursor && !cursor) throw new HttpError(400, 'Invalid cursor')
  res.json(
    await leadService.listLeadsForOrg(currentOrg(req).id, {
      status: query.status,
      q: query.q,
      cursor,
      limit: query.limit,
    }),
  )
}

export async function getSummary(
  req: Request,
  res: Response<LeadSummaryResponse>,
) {
  res.json(await leadService.getLeadSummary(currentOrg(req).id))
}

export async function updateLead(
  req: Request<LeadIdParams, LeadResponse, UpdateLeadInput>,
  res: Response<LeadResponse>,
) {
  res.json(
    await leadService.updateLeadStatus(
      currentOrg(req).id,
      req.params.leadId,
      req.body.status,
    ),
  )
}

export async function deleteLead(req: Request<LeadIdParams>, res: Response) {
  await leadService.deleteLead(currentOrg(req).id, req.params.leadId)
  res.status(204).end()
}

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
  await streamRecording(sid, res)
}

export async function getCallRecording(
  req: Request<LeadCallParams>,
  res: Response,
) {
  const sid = await leadService.getCallRecordingSid(
    currentOrg(req).id,
    req.params.leadId,
    req.params.callId,
  )
  await streamRecording(sid, res)
}

async function streamRecording(sid: string, res: Response) {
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
