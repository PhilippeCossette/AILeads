import type { HealthResponse } from '../contracts/health.js'

export function getHealthStatus(): HealthResponse {
  return { status: 'ok' }
}
