import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import app from '../app.js'
import type { OrganizationResponse } from '../contracts/organization.js'
import { HttpError } from '../lib/http-error.js'
import * as organizationService from '../services/organization.service.js'
import { mockLoggedIn } from '../test/session.js'

vi.mock('../services/organization.service.js')
const service = vi.mocked(organizationService)

const orgResponse: OrganizationResponse = {
  id: 'org_1',
  name: 'Rénovations Tremblay',
  timezone: 'America/Toronto',
  plan: null,
  role: 'owner',
  dailyReminder: true,
  hours: [{ dayOfWeek: 1, opensAt: '08:00', closesAt: '17:00' }],
}
const validInput = {
  name: 'Rénovations Tremblay',
  hours: [{ dayOfWeek: 1, opensAt: '08:00', closesAt: '17:00' }],
}

describe('/api/organization', () => {
  beforeEach(() => {
    service.getMembershipForUser.mockResolvedValue(null)
    service.createOrganization.mockResolvedValue(orgResponse)
    service.getOrganization.mockResolvedValue(orgResponse)
    service.updateOrganization.mockResolvedValue(orgResponse)
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('POST (onboarding)', () => {
    it('401 without a session', async () => {
      const res = await request(app).post('/api/organization').send(validInput)
      expect(res.status).toBe(401)
      expect(service.createOrganization).not.toHaveBeenCalled()
    })

    it.each([
      ['empty name', { ...validInput, name: '' }],
      [
        'closes before opens',
        {
          ...validInput,
          hours: [{ dayOfWeek: 1, opensAt: '17:00', closesAt: '08:00' }],
        },
      ],
      [
        'duplicate day',
        { ...validInput, hours: [validInput.hours[0], validInput.hours[0]] },
      ],
    ])('400 on %s', async (_label, body) => {
      mockLoggedIn()
      const res = await request(app).post('/api/organization').send(body)
      expect(res.status).toBe(400)
      expect(typeof res.body.error).toBe('string')
      expect(service.createOrganization).not.toHaveBeenCalled()
    })

    it('creates for the SESSION user and ignores ids sent in the body', async () => {
      mockLoggedIn('user_1')
      const res = await request(app)
        .post('/api/organization')
        .send({
          ...validInput,
          userId: 'someone_else',
          organizationId: 'org_x',
        })

      expect(res.status).toBe(201)
      expect(res.body).toEqual(orgResponse)
      expect(service.createOrganization).toHaveBeenCalledWith(
        'user_1',
        validInput,
      )
    })

    it('409 when the user already has an organization', async () => {
      mockLoggedIn()
      service.createOrganization.mockRejectedValue(
        new HttpError(409, 'Organization already exists'),
      )
      const res = await request(app).post('/api/organization').send(validInput)
      expect(res.status).toBe(409)
      expect(res.body).toEqual({ error: 'Organization already exists' })
    })
  })

  describe('GET', () => {
    it('401 without a session', async () => {
      expect((await request(app).get('/api/organization')).status).toBe(401)
    })

    it('404 before onboarding', async () => {
      mockLoggedIn()
      const res = await request(app).get('/api/organization')
      expect(res.status).toBe(404)
      expect(res.body).toEqual({ error: 'No organization' })
    })

    it("returns the session user's organization", async () => {
      mockLoggedIn('user_1')
      const membership = { id: 'org_1', name: 'R', role: 'owner' as const }
      service.getMembershipForUser.mockResolvedValue(membership)

      const res = await request(app).get('/api/organization')
      expect(res.status).toBe(200)
      expect(service.getMembershipForUser).toHaveBeenCalledWith('user_1')
      expect(service.getOrganization).toHaveBeenCalledWith(membership)
    })
  })

  describe('PATCH', () => {
    it('403 for a plain member', async () => {
      mockLoggedIn()
      service.getMembershipForUser.mockResolvedValue({
        id: 'org_1',
        name: 'R',
        role: 'member',
      })
      const res = await request(app)
        .patch('/api/organization')
        .send({ name: 'Nouveau' })
      expect(res.status).toBe(403)
      expect(service.updateOrganization).not.toHaveBeenCalled()
    })

    it('400 when nothing to update', async () => {
      mockLoggedIn()
      service.getMembershipForUser.mockResolvedValue({
        id: 'org_1',
        name: 'R',
        role: 'owner',
      })
      const res = await request(app).patch('/api/organization').send({})
      expect(res.status).toBe(400)
    })

    it('turns the daily reminder off', async () => {
      mockLoggedIn()
      const membership = { id: 'org_1', name: 'R', role: 'owner' as const }
      service.getMembershipForUser.mockResolvedValue(membership)
      const res = await request(app)
        .patch('/api/organization')
        .send({ dailyReminder: false })
      expect(res.status).toBe(200)
      expect(service.updateOrganization).toHaveBeenCalledWith(membership, {
        dailyReminder: false,
      })
    })

    it('updates the organization from the membership, not the body', async () => {
      mockLoggedIn()
      const membership = { id: 'org_1', name: 'R', role: 'admin' as const }
      service.getMembershipForUser.mockResolvedValue(membership)
      const res = await request(app)
        .patch('/api/organization')
        .send({ name: 'Nouveau', id: 'org_other' })
      expect(res.status).toBe(200)
      expect(service.updateOrganization).toHaveBeenCalledWith(membership, {
        name: 'Nouveau',
      })
    })
  })
})
