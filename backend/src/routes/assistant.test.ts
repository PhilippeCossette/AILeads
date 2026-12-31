import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import app from '../app.js'
import * as previewService from '../services/assistant-preview.service.js'
import * as organizationService from '../services/organization.service.js'
import { mockLoggedIn } from '../test/session.js'

vi.mock('../services/organization.service.js')
vi.mock('../services/assistant-preview.service.js')
const orgService = vi.mocked(organizationService)
const preview = vi.mocked(previewService)

const asRole = (role: 'owner' | 'admin' | 'member') =>
  orgService.getMembershipForUser.mockResolvedValue({
    id: 'org_1',
    name: 'R',
    role,
  })

const messages = [{ direction: 'inbound', body: "J'ai une fuite" }]

describe('/api/assistant/preview', () => {
  beforeEach(() => {
    mockLoggedIn()
    asRole('owner')
    preview.getFirstMessage.mockResolvedValue({ firstMessage: 'Bonjour' })
    preview.previewTurn.mockResolvedValue({
      reply: 'Merci!',
      closing: false,
      fields: {
        callerName: null,
        address: null,
        jobDescription: 'fuite',
        callbackTime: null,
        urgency: null,
        serviceName: null,
        fitIssue: null,
        flags: [],
        openQuestions: [],
      },
    })
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('401 without a session', async () => {
    vi.restoreAllMocks()
    const responses = await Promise.all([
      request(app).get('/api/assistant/preview'),
      request(app).post('/api/assistant/preview').send({ messages }),
    ])
    expect(responses.map((res) => res.status)).toEqual([401, 401])
  })

  it('403 for a plain member', async () => {
    asRole('member')
    const res = await request(app)
      .post('/api/assistant/preview')
      .send({ messages })
    expect(res.status).toBe(403)
    expect(preview.previewTurn).not.toHaveBeenCalled()
  })

  it('runs the turn for the SESSION organization', async () => {
    const res = await request(app)
      .post('/api/assistant/preview')
      .send({ organizationId: 'org_x', messages })
    expect(res.status).toBe(200)
    expect(res.body.reply).toBe('Merci!')
    expect(preview.previewTurn).toHaveBeenCalledWith('org_1', { messages })
  })

  it('returns the first SMS', async () => {
    const res = await request(app).get('/api/assistant/preview')
    expect(res.body).toEqual({ firstMessage: 'Bonjour' })
    expect(preview.getFirstMessage).toHaveBeenCalledWith('org_1')
  })

  it('400 when the last message is not the client’s, or too many', async () => {
    const responses = await Promise.all([
      request(app)
        .post('/api/assistant/preview')
        .send({
          messages: [...messages, { direction: 'outbound', body: 'Ok' }],
        }),
      request(app)
        .post('/api/assistant/preview')
        .send({ messages: Array.from({ length: 13 }, () => messages[0]) }),
      request(app).post('/api/assistant/preview').send({ messages: [] }),
      request(app)
        .post('/api/assistant/preview')
        .send({ messages: [{ direction: 'inbound', body: 'x'.repeat(501) }] }),
    ])
    expect(responses.map((res) => res.status)).toEqual([400, 400, 400, 400])
    expect(preview.previewTurn).not.toHaveBeenCalled()
  })
})
