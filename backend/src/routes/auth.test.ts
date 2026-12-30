import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import app from '../app.js'
import * as organizationService from '../services/organization.service.js'
import { mockLoggedIn } from '../test/session.js'

vi.mock('../services/organization.service.js')

describe('auth', () => {
  beforeEach(() => {
    vi.mocked(organizationService.getMembershipForUser).mockResolvedValue(null)
  })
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

  it('GET /api/me returns the user with no organization before onboarding', async () => {
    const getSession = mockLoggedIn()
    const res = await request(app).get('/api/me')

    expect(res.status).toBe(200)
    expect(res.body).toEqual({
      id: 'user_1',
      email: 'jean@example.com',
      name: 'Jean Tremblay',
      emailVerified: true,
      organization: null,
    })
    expect(getSession).toHaveBeenCalledOnce()
    expect(organizationService.getMembershipForUser).toHaveBeenCalledWith(
      'user_1',
    )
  })

  it('GET /api/me includes the organization after onboarding', async () => {
    mockLoggedIn()
    vi.mocked(organizationService.getMembershipForUser).mockResolvedValue({
      id: 'org_1',
      name: 'Rénovations Tremblay',
      role: 'owner',
    })
    const res = await request(app).get('/api/me')
    expect(res.body.organization).toEqual({
      id: 'org_1',
      name: 'Rénovations Tremblay',
      role: 'owner',
    })
  })
})
