import type { LeadStatus } from 'backend/src/contracts/lead'

// Local copy (no runtime import from backend), checked against the contract.
export const LEAD_STATUSES = [
  'new',
  'contacted',
  'won',
  'lost',
] as const satisfies readonly LeadStatus[]

// Same limits as the contract's leadListQuerySchema.q.
export const LEAD_SEARCH_MIN = 2
export const LEAD_SEARCH_MAX = 100

export function isLeadStatus(value: unknown): value is LeadStatus {
  return LEAD_STATUSES.some((status) => status === value)
}

export type DashboardSearch = {
  status?: LeadStatus
  q?: string
}

// The dashboard's URL search (?status=&q=). Anything invalid is dropped.
export function parseDashboardSearch(
  search: Record<string, unknown>,
): DashboardSearch {
  const q = typeof search.q === 'string' ? search.q.trim() : ''
  return {
    status: isLeadStatus(search.status) ? search.status : undefined,
    q: q ? q.slice(0, LEAD_SEARCH_MAX) : undefined,
  }
}

// The API rejects 1-character searches: send nothing until there are 2.
export function searchParam(q: string | undefined): string | undefined {
  const trimmed = q?.trim() ?? ''
  return trimmed.length >= LEAD_SEARCH_MIN ? trimmed : undefined
}
