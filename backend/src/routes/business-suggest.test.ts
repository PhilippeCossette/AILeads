import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import app from '../app.js'
import { HttpError } from '../lib/http-error.js'
import * as suggestService from '../services/business-suggest.service.js'
import * as organizationService from '../services/organization.service.js'
import { mockLoggedIn } from '../test/session.js'

vi.mock('../services/organization.service.js')
vi.mock('../services/business-suggest.service.js')
const orgService = vi.mocked(organizationService)
const suggest = vi.mocked(suggestService)

const asRole = (role: 'owner' | 'admin' | 'member') =>
  orgService.getMembershipForUser.mockResolvedValue({
    id: 'org_1',
    name: 'R',
    role,
  })

const draft = {
  trade: 'Plombier',
  description: null,
  serviceCities: ['Laval'],
  acceptsEmergencies: null,
  services: [],
  faqs: [],
  hours: null,
  sources: ['https://plomberie.ca/'],
}

describe('POST /api/business/suggest', () => {
  beforeEach(() => {
    mockLoggedIn()
    asRole('owner')
    suggest.suggestProfile.mockResolvedValue(draft)
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('401 without a session', async () => {
    vi.restoreAllMocks()
    const res = await request(app)
      .post('/api/business/suggest')
      .send({ website: 'plomberie.ca' })
    expect(res.status).toBe(401)
  })

  it('403 for a plain member', async () => {
    asRole('member')
    const res = await request(app)
      .post('/api/business/suggest')
      .send({ website: 'plomberie.ca' })
    expect(res.status).toBe(403)
    expect(suggest.suggestProfile).not.toHaveBeenCalled()
  })

  it('returns the draft for his own organization, with a full URL', async () => {
    const res = await request(app)
      .post('/api/business/suggest')
      .send({ website: 'plomberie.ca/services' })
    expect(res.status).toBe(200)
    expect(res.body).toEqual(draft)
    expect(suggest.suggestProfile).toHaveBeenCalledWith('org_1', {
      website: 'https://plomberie.ca/services',
    })
  })

  it.each([
    'localhost',
    'http://127.0.0.1/',
    'https://[::1]/',
    'ftp://plomberie.ca',
    'app.localhost',
    '',
  ])('400 for %j', async (website) => {
    const res = await request(app)
      .post('/api/business/suggest')
      .send({ website })
    expect(res.status).toBe(400)
    expect(suggest.suggestProfile).not.toHaveBeenCalled()
  })

  it('passes the service status on (site unreadable, too many)', async () => {
    suggest.suggestProfile.mockRejectedValueOnce(
      new HttpError(422, 'The website could not be read'),
    )
    const res = await request(app)
      .post('/api/business/suggest')
      .send({ website: 'plomberie.ca' })
    expect(res.status).toBe(422)
  })
})
