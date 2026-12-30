import type { Request, Response } from 'express'
import type { MeResponse } from '../contracts/me.js'
import { currentUser } from '../middleware/require-auth.js'
import * as meService from '../services/me.service.js'

export async function getMe(req: Request, res: Response<MeResponse>) {
  res.json(await meService.getMe(currentUser(req)))
}
