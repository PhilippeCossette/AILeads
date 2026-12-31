import type { Request, Response } from 'express'
import type {
  BusinessFaqsResponse,
  BusinessProfileDraft,
  BusinessServicesResponse,
  BusinessSuggestInput,
  PutBusinessFaqsInput,
  PutBusinessServicesInput,
} from '../contracts/business.js'
import { currentOrg } from '../middleware/require-org.js'
import { suggestProfile } from '../services/business-suggest.service.js'
import * as businessService from '../services/business.service.js'

type Params = Record<string, string>

export async function listServices(
  req: Request,
  res: Response<BusinessServicesResponse>,
) {
  res.json(await businessService.listServices(currentOrg(req).id))
}

export async function putServices(
  req: Request<Params, BusinessServicesResponse, PutBusinessServicesInput>,
  res: Response<BusinessServicesResponse>,
) {
  res.json(await businessService.putServices(currentOrg(req).id, req.body))
}

export async function listFaqs(
  req: Request,
  res: Response<BusinessFaqsResponse>,
) {
  res.json(await businessService.listFaqs(currentOrg(req).id))
}

export async function putFaqs(
  req: Request<Params, BusinessFaqsResponse, PutBusinessFaqsInput>,
  res: Response<BusinessFaqsResponse>,
) {
  res.json(await businessService.putFaqs(currentOrg(req).id, req.body))
}

export async function suggest(
  req: Request<Params, BusinessProfileDraft, BusinessSuggestInput>,
  res: Response<BusinessProfileDraft>,
) {
  res.json(await suggestProfile(currentOrg(req).id, req.body))
}
