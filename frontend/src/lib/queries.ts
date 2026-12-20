import { queryOptions } from '@tanstack/react-query'
import { getMe, getOrganization } from './api'

export const meQuery = queryOptions({
  queryKey: ['me'],
  queryFn: getMe,
  retry: false,
})

export const organizationQuery = queryOptions({
  queryKey: ['organization'],
  queryFn: getOrganization,
})
