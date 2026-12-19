import request from 'supertest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import app from '../app.js'
import { auth } from '../lib/auth.js'
import type { AuthSession } from '../lib/auth.js'

const fakeSession: AuthSession = {
  user: {
    id: 'user_1',
    email: 'jean@example.com',
    name: 'Jean Tremblay',
    emailVerified: false,
    image: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  session: {
    id: 'session_1',
    token: 'token_1',
    userId: 'user_1',
    expiresAt: new Date(Date.now() + 60_000),
    createdAt: new Date(),
    updatedAt: new Date(),
    ipAddress: null,
    userAgent: null,
  },
}

describe('auth', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('mounts Better Auth under /api/auth', async () => {
    const res = await request(app).get('/api/auth/ok')
    expect(res.status).toBe(200)
    expect(res.body).toEqual({ ok: true })
  })

  it('GET /api/me returns 401 without a session', async () => {
    const res = await request(app).get('/api/me')
    expect(res.status).toBe(401)
    expect(res.body).toEqual({ error: 'Unauthorized' })
  })

  it('GET /api/me returns the logged-in user', async () => {
    const getSession = vi
      .spyOn(auth.api, 'getSession')
      .mockResolvedValue(fakeSession)

    const res = await request(app)
      .get('/api/me')
      .set('Cookie', 'better-auth.session_token=token_1')

    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      id: 'user_1',
      email: 'jean@example.com',
      name: 'Jean Tremblay',
    })
    expect(getSession).toHaveBeenCalledOnce()
  })
})
