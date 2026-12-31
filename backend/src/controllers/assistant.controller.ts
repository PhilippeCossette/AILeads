import type { Request, Response } from 'express'
import type {
  AssistantFirstMessageResponse,
  AssistantPreviewInput,
  AssistantPreviewResponse,
} from '../contracts/assistant.js'
import { currentOrg } from '../middleware/require-org.js'
import * as previewService from '../services/assistant-preview.service.js'

export async function getFirstMessage(
  req: Request,
  res: Response<AssistantFirstMessageResponse>,
) {
  res.json(await previewService.getFirstMessage(currentOrg(req).id))
}

export async function preview(
  req: Request<
    Record<string, string>,
    AssistantPreviewResponse,
    AssistantPreviewInput
  >,
  res: Response<AssistantPreviewResponse>,
) {
  res.json(await previewService.previewTurn(currentOrg(req).id, req.body))
}
