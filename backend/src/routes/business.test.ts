import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import app from '../app.js'
import { HttpError } from '../lib/http-error.js'
import * as businessService from '../services/business.service.js'
import * as organizationService from '../services/organization.service.js'
import { mockLoggedIn } from '../test/session.js'

vi.mock('../services/organization.service.js')
vi.mock('../services/business.service.js')
const orgService = vi.mocked(organizationService)
const business = vi.mocked(businessService)

const SERVICE_ID = '6f1c1f0e-8d8a-4f3e-9f0a-2b1c3d4e5f60'
const service = {
  name: 'Chauffe-eau',
  offered: true,
  priceMin: 150,
  priceMax: 250,
  priceUnit: 'job',
  note: null,
}

const asRole = (role: 'owner' | 'admin' | 'member') =>
  orgService.getMembershipForUser.mockResolvedValue({
    id: 'org_1',
    name: 'R',
    role,
  })

describe('/api/business', () => {
  beforeEach(() => {
    mockLoggedIn()
    asRole('owner')
    business.listServices.mockResolvedValue({ services: [] })
    business.putServices.mockResolvedValue({ services: [] })
    business.listFaqs.mockResolvedValue({ faqs: [] })
    business.putFaqs.mockResolvedValue({ faqs: [] })
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('401 without a session', async () => {
    vi.restoreAllMocks()
    const responses = await Promise.all([
      request(app).get('/api/business/services'),
      request(app).put('/api/business/services').send({ services: [] }),
      request(app).get('/api/business/faqs'),
      request(app).put('/api/business/faqs').send({ faqs: [] }),
    ])
    expect(responses.map((res) => res.status)).toEqual([401, 401, 401, 401])
  })

  it('lists the SESSION organization only', async () => {
    const res = await request(app).get('/api/business/services')
    expect(res.status).toBe(200)
    expect(business.listServices).toHaveBeenCalledWith('org_1')
  })

  it('saves the list for the SESSION organization, ids sent in the body ignored', async () => {
    const res = await request(app)
      .put('/api/business/services')
      .send({
        organizationId: 'org_x',
        services: [{ ...service, id: SERVICE_ID, organizationId: 'org_x' }],
      })
    expect(res.status).toBe(200)
    expect(business.putServices).toHaveBeenCalledWith('org_1', {
      services: [{ ...service, id: SERVICE_ID }],
    })
  })

  it('403 for a plain member', async () => {
    asRole('member')
    const res = await request(app)
      .put('/api/business/services')
      .send({ services: [] })
    expect(res.status).toBe(403)
    expect(business.putServices).not.toHaveBeenCalled()
  })

  it.each([
    ['one price only', { ...service, priceMax: null }],
    ['a reversed range', { ...service, priceMin: 300 }],
    ['a negative price', { ...service, priceMin: -5, priceMax: 10 }],
    ['an empty name', { ...service, name: '  ' }],
    ['a bad unit', { ...service, priceUnit: 'week' }],
    ['a non-uuid id', { ...service, id: 'svc_1' }],
  ])('400 for %s', async (_label, row) => {
    const res = await request(app)
      .put('/api/business/services')
      .send({ services: [row] })
    expect(res.status).toBe(400)
    expect(business.putServices).not.toHaveBeenCalled()
  })

  it('400 for too many services', async () => {
    const res = await request(app)
      .put('/api/business/services')
      .send({ services: Array.from({ length: 31 }, () => service) })
    expect(res.status).toBe(400)
  })

  it('passes on an unknown service id as a 400', async () => {
    business.putServices.mockRejectedValue(
      new HttpError(400, 'Unknown service'),
    )
    const res = await request(app)
      .put('/api/business/services')
      .send({ services: [{ ...service, id: SERVICE_ID }] })
    expect(res.status).toBe(400)
    expect(res.body.error).toBe('Unknown service')
  })

  it('saves the answers, trimmed', async () => {
    const res = await request(app)
      .put('/api/business/faqs')
      .send({ faqs: [{ question: ' Estimation? ', answer: ' Gratuite. ' }] })
    expect(res.status).toBe(200)
    expect(business.putFaqs).toHaveBeenCalledWith('org_1', {
      faqs: [{ question: 'Estimation?', answer: 'Gratuite.' }],
    })
  })

  it('400 for an empty answer', async () => {
    const res = await request(app)
      .put('/api/business/faqs')
      .send({ faqs: [{ question: 'Estimation?', answer: '' }] })
    expect(res.status).toBe(400)
  })
})
