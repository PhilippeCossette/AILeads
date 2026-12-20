import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query'
import type { LeadListParams } from './api'
import {
  getLead,
  getLeadSummary,
  getMe,
  getOrganization,
  getPhoneNumber,
  listLeads,
} from './api'

export const meQuery = queryOptions({
  queryKey: ['me'],
  queryFn: getMe,
  retry: false,
})

export const organizationQuery = queryOptions({
  queryKey: ['organization'],
  queryFn: getOrganization,
})

export const phoneNumberQuery = queryOptions({
  queryKey: ['phone-number'],
  queryFn: getPhoneNumber,
})

// Everything about leads lives under ['leads'], so one
// invalidateQueries({ queryKey: leadKeys.all }) refreshes the list, the
// counts and the open lead.
export const leadKeys = {
  all: ['leads'] as const,
  lists: ['leads', 'list'] as const,
}

// The dashboard polls while the tab is visible (no push yet).
export const LEADS_REFETCH_MS = 30_000

export const leadQuery = (leadId: string) =>
  queryOptions({
    queryKey: [...leadKeys.all, 'detail', leadId],
    queryFn: () => getLead(leadId),
  })

export const leadSummaryQuery = queryOptions({
  queryKey: [...leadKeys.all, 'summary'],
  queryFn: getLeadSummary,
})

export const leadListQuery = (filters: Omit<LeadListParams, 'cursor'>) =>
  infiniteQueryOptions({
    queryKey: [...leadKeys.lists, filters],
    queryFn: ({ pageParam }) => listLeads({ ...filters, cursor: pageParam }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
  })
