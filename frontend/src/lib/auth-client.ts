import { createAuthClient } from 'better-auth/react'
import { BACKEND_URL } from './config'

// Better Auth client (sign-up, sign-in, sign-out). Talks to the backend's
// /api/auth routes with the session cookie.
export const authClient = createAuthClient({
  baseURL: BACKEND_URL,
  basePath: '/api/auth',
  fetchOptions: { credentials: 'include' },
})
