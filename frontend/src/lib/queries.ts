import { queryOptions } from '@tanstack/react-query'
import { getLead, getMe, getOrganization, getPhoneNumber } from './api'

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

export const leadQuery = (leadId: string) =>
  queryOptions({
    queryKey: ['lead', leadId],
    queryFn: () => getLead(leadId),
  })
