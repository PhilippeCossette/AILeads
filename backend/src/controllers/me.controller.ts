import type { Request, Response } from 'express'
import type { MeResponse } from '../contracts/me.js'
import { currentUser } from '../middleware/require-auth.js'

export function getMe(req: Request, res: Response<MeResponse>) {
  const { id, email, name } = currentUser(req)
  res.json({ id, email, name })
}
