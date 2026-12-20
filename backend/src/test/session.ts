import { vi } from 'vitest'
import { auth } from '../lib/auth.js'
import type { AuthSession } from '../lib/auth.js'

// Test helper: pretend a user is logged in (Better Auth session lookup mocked).
export function fakeSession(userId = 'user_1'): AuthSession {
  const now = new Date()
  return {
    user: {
      id: userId,
      email: 'jean@example.com',
      name: 'Jean Tremblay',
      emailVerified: true,
      image: null,
      createdAt: now,
      updatedAt: now,
    },
    session: {
      id: 'session_1',
      token: 'token_1',
      userId,
      expiresAt: new Date(now.getTime() + 60_000),
      createdAt: now,
      updatedAt: now,
      ipAddress: null,
      userAgent: null,
    },
  }
}

export function mockLoggedIn(userId = 'user_1') {
  return vi.spyOn(auth.api, 'getSession').mockResolvedValue(fakeSession(userId))
}
