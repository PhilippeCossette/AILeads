import type { ErrorResponse } from 'backend/src/contracts/error'
import type { MeResponse } from 'backend/src/contracts/me'
import type {
  CreateOrganizationInput,
  OrganizationResponse,
  UpdateOrganizationInput,
} from 'backend/src/contracts/organization'
import { BACKEND_URL } from './config'

export const API_URL = `${BACKEND_URL}/api`

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
}

// Every backend call goes through here: base URL, cookies, JSON, JSON errors.
async function request<T>(
  path: string,
  { method = 'GET', body }: RequestOptions = {},
): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, {
    method,
    credentials: 'include',
    ...(body === undefined
      ? {}
      : {
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }),
  })
  if (!res.ok) {
    const data = (await res.json().catch(() => null)) as ErrorResponse | null
    throw new ApiError(
      res.status,
      data?.error ?? `Request failed (${res.status})`,
    )
  }
  return (await res.json()) as T
}

export function isUnauthorized(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401
}

// One typed function per endpoint, typed with the backend contracts.
export const getMe = () => request<MeResponse>('/me')

export const getOrganization = () =>
  request<OrganizationResponse>('/organization')

export const createOrganization = (input: CreateOrganizationInput) =>
  request<OrganizationResponse>('/organization', {
    method: 'POST',
    body: input,
  })

export const updateOrganization = (input: UpdateOrganizationInput) =>
  request<OrganizationResponse>('/organization', {
    method: 'PATCH',
    body: input,
  })
