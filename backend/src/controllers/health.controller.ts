import type { Request, Response } from 'express'
import type { HealthResponse } from '../contracts/health.js'
import { getHealthStatus } from '../services/health.service.js'

export function getHealth(_req: Request, res: Response<HealthResponse>) {
  res.json(getHealthStatus())
}
