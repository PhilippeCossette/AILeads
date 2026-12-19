import type { ErrorResponse } from 'backend/src/contracts/error'
import type { HealthResponse } from 'backend/src/contracts/health'

export const API_URL = `${import.meta.env.VITE_API_URL ?? 'http://localhost:3001'}/api`

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

// Every backend call goes through here: base URL, cookies, JSON errors.
async function request<T>(path: string): Promise<T> {
  const res = await fetch(`${API_URL}${path}`, { credentials: 'include' })
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as ErrorResponse | null
    throw new ApiError(
      res.status,
      body?.error ?? `Request failed (${res.status})`,
    )
  }
  return (await res.json()) as T
}

// One typed function per endpoint, typed with the backend contracts.
export const getHealth = () => request<HealthResponse>('/health')
