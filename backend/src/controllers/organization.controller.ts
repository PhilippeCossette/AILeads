import type { Request, Response } from 'express'
import type {
  CreateOrganizationInput,
  OrganizationResponse,
  UpdateOrganizationInput,
} from '../contracts/organization.js'
import { currentUser } from '../middleware/require-auth.js'
import { currentOrg } from '../middleware/require-org.js'
import * as organizationService from '../services/organization.service.js'

type Params = Record<string, string>

export async function createOrganization(
  req: Request<Params, OrganizationResponse, CreateOrganizationInput>,
  res: Response<OrganizationResponse>,
) {
  const org = await organizationService.createOrganization(
    currentUser(req).id,
    req.body,
  )
  res.status(201).json(org)
}

export async function getOrganization(
  req: Request,
  res: Response<OrganizationResponse>,
) {
  res.json(await organizationService.getOrganization(currentOrg(req)))
}

export async function completeOnboarding(
  req: Request,
  res: Response<OrganizationResponse>,
) {
  res.json(await organizationService.completeOnboarding(currentOrg(req)))
}

export async function updateOrganization(
  req: Request<Params, OrganizationResponse, UpdateOrganizationInput>,
  res: Response<OrganizationResponse>,
) {
  res.json(
    await organizationService.updateOrganization(currentOrg(req), req.body),
  )
}
