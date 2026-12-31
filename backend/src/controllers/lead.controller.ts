import type { Request, Response } from 'express'
import type {
  CreateLeadInput,
  LeadDraft,
  LeadDraftInput,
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
import * as leadDraftService from '../services/lead-draft.service.js'
import * as leadService from '../services/lead.service.js'
import { streamRecording } from './stream-recording.js'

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

export async function createLead(
  req: Request<Record<string, string>, LeadResponse, CreateLeadInput>,
  res: Response<LeadResponse>,
) {
  res
    .status(201)
    .json(await leadService.createLeadForOrg(currentOrg(req).id, req.body))
}

export async function draftLead(
  req: Request<Record<string, string>, LeadDraft, LeadDraftInput>,
  res: Response<LeadDraft>,
) {
  res.json(
    await leadDraftService.draftLeadForOrg(currentOrg(req).id, req.body.text),
  )
}

export async function updateLead(
  req: Request<LeadIdParams, LeadResponse, UpdateLeadInput>,
  res: Response<LeadResponse>,
) {
  res.json(
    await leadService.updateLeadForOrg(
      currentOrg(req).id,
      req.params.leadId,
      req.body,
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

export async function getVoicemail(req: Request<LeadIdParams>, res: Response) {
  const sid = await leadService.getVoicemailSid(
    currentOrg(req).id,
    req.params.leadId,
  )
  await streamRecording(sid, res)
}
