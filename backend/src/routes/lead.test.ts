import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import app from '../app.js'
import type { LeadResponse } from '../contracts/lead.js'
import { HttpError } from '../lib/http-error.js'
import { encodeLeadCursor } from '../lib/lead-cursor.js'
import * as leadDraftService from '../services/lead-draft.service.js'
import * as leadService from '../services/lead.service.js'
import * as organizationService from '../services/organization.service.js'
import * as twilioService from '../services/twilio.service.js'
import { mockLoggedIn } from '../test/session.js'

vi.mock('../services/organization.service.js')
vi.mock('../services/lead.service.js')
vi.mock('../services/lead-draft.service.js')
vi.mock('../services/twilio.service.js')
const orgService = vi.mocked(organizationService)
const leads = vi.mocked(leadService)
const drafts = vi.mocked(leadDraftService)
const twilio = vi.mocked(twilioService)

const LEAD_ID = '6f1c1f0e-8d8a-4f3e-9f0a-2b1c3d4e5f60'

const leadResponse: LeadResponse = {
  id: LEAD_ID,
  source: 'phone',
  callerPhone: '+15145550001',
  callerName: 'Marie Tremblay',
  address: 'Laval',
  jobDescription: "fuite sous l'évier",
  callbackTime: 'jeudi 31 décembre, après 17 h',
  callbackFrom: '2026-12-31T17:00',
  callbackUntil: '2026-12-31T23:59',
  urgent: true,
  urgency: 'today',
  serviceId: null,
  serviceName: null,
  openQuestions: [],
  fitIssue: null,
  flags: [],
  safetyFlag: false,
  intakeStatus: 'completed',
  status: 'new',
  hasVoicemail: true,
  voicemailDurationSeconds: 12,
  voicemailTranscript: "Bonjour, c'est Marie",
  voicemailTranscriptClean: null,
  createdAt: '2026-12-20T00:00:00.000Z',
  messages: [],
}

const leadInput = {
  callerPhone: '514 555-0001',
  callerName: 'Marie',
  address: 'Laval',
  jobDescription: 'fuite',
  callbackFrom: '2027-01-04T08:00',
  callbackUntil: '2027-01-04T12:00',
  callbackTime: null,
  urgency: 'this_week' as const,
  serviceId: null,
}
const draft = {
  callerPhone: '+15145550001',
  callerName: 'Marie',
  address: 'Laval',
  jobDescription: 'fuite',
  callbackTime: 'lundi 4 janvier 2027, entre 8 h et 12 h',
  callbackFrom: '2027-01-04T08:00',
  callbackUntil: '2027-01-04T12:00',
  urgency: 'this_week' as const,
  toCheck: [],
}

describe('/api/leads', () => {
  beforeEach(() => {
    mockLoggedIn('user_1')
    orgService.getMembershipForUser.mockResolvedValue({
      id: 'org_1',
      name: 'Rénovations Tremblay',
      role: 'owner',
    })
    leads.getLeadForOrg.mockResolvedValue(leadResponse)
    leads.getVoicemailSid.mockResolvedValue('RE1')
    leads.listLeadsForOrg.mockResolvedValue({ leads: [], nextCursor: null })
    leads.getLeadSummary.mockResolvedValue({
      monthCount: 3,
      missedCallsMonth: 2,
      byStatus: { new: 1, contacted: 1, won: 1, lost: 0 },
    })
    leads.updateLeadForOrg.mockResolvedValue({ ...leadResponse, status: 'won' })
    leads.deleteLead.mockResolvedValue()
    leads.createLeadForOrg.mockResolvedValue(leadResponse)
    drafts.draftLeadForOrg.mockResolvedValue(draft)
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('401 without a session', async () => {
    vi.restoreAllMocks()
    const responses = await Promise.all([
      request(app).get(`/api/leads/${LEAD_ID}`),
      request(app).get('/api/leads'),
      request(app).get('/api/leads/summary'),
      request(app).patch(`/api/leads/${LEAD_ID}`).send({ status: 'won' }),
      request(app).delete(`/api/leads/${LEAD_ID}`),
      request(app).post('/api/leads').send(leadInput),
      request(app).post('/api/leads/draft').send({ text: 'Marie' }),
    ])
    expect(responses.map((r) => r.status)).toEqual(Array(7).fill(401))
  })

  describe('GET /api/leads', () => {
    it('lists within the SESSION organization with the parsed options', async () => {
      const res = await request(app)
        .get('/api/leads')
        .query({ status: 'won', q: '  Marie ', limit: '5' })
      expect(res.status).toBe(200)
      expect(res.body).toEqual({ leads: [], nextCursor: null })
      expect(leads.listLeadsForOrg).toHaveBeenCalledWith('org_1', {
        status: 'won',
        q: 'Marie',
        cursor: null,
        limit: 5,
      })
    })

    it('defaults to 20 leads, all statuses', async () => {
      await request(app).get('/api/leads')
      expect(leads.listLeadsForOrg).toHaveBeenCalledWith('org_1', {
        status: undefined,
        q: undefined,
        cursor: null,
        limit: 20,
      })
    })

    it('decodes the cursor', async () => {
      const cursor = {
        createdAt: '2026-12-20T14:03:07.123456Z',
        id: LEAD_ID,
      }
      await request(app)
        .get('/api/leads')
        .query({ cursor: encodeLeadCursor(cursor) })
      expect(leads.listLeadsForOrg).toHaveBeenCalledWith(
        'org_1',
        expect.objectContaining({ cursor }),
      )
    })

    it.each([
      ['a bad status', { status: 'archived' }],
      ['limit 0', { limit: '0' }],
      ['limit 51', { limit: '51' }],
      ['a 1-char search', { q: 'a' }],
      ['a 101-char search', { q: 'a'.repeat(101) }],
      ['a bad cursor', { cursor: 'not-a-cursor' }],
    ])('400 for %s', async (_label, query) => {
      const res = await request(app).get('/api/leads').query(query)
      expect(res.status).toBe(400)
      expect(leads.listLeadsForOrg).not.toHaveBeenCalled()
    })
  })

  describe('GET /api/leads/summary', () => {
    it('is not caught by /:leadId and uses the SESSION organization', async () => {
      const res = await request(app).get('/api/leads/summary')
      expect(res.status).toBe(200)
      expect(res.body.monthCount).toBe(3)
      expect(leads.getLeadSummary).toHaveBeenCalledWith('org_1')
      expect(leads.getLeadForOrg).not.toHaveBeenCalled()
    })
  })

  describe('PATCH /api/leads/:leadId', () => {
    it('updates the status within the SESSION organization', async () => {
      const res = await request(app)
        .patch(`/api/leads/${LEAD_ID}`)
        .send({ status: 'won' })
      expect(res.status).toBe(200)
      expect(res.body.status).toBe('won')
      expect(leads.updateLeadForOrg).toHaveBeenCalledWith('org_1', LEAD_ID, {
        status: 'won',
      })
    })

    it('changes only the fields sent, empty ones as null', async () => {
      const res = await request(app)
        .patch(`/api/leads/${LEAD_ID}`)
        .send({ callerName: ' Paul ', address: '  ', organizationId: 'org_x' })
      expect(res.status).toBe(200)
      expect(leads.updateLeadForOrg).toHaveBeenCalledWith('org_1', LEAD_ID, {
        callerName: 'Paul',
        address: null,
      })
    })

    it.each([
      ['a bad status', LEAD_ID, { status: 'archived' }],
      ['an empty body', LEAD_ID, {}],
      ['a foreign number', LEAD_ID, { callerPhone: '212 555-0001' }],
      ['a non-uuid id', 'not-a-uuid', { status: 'won' }],
      ['a callback field alone', LEAD_ID, { callbackFrom: '2027-01-04T08:00' }],
      [
        'a callback window that ends first',
        LEAD_ID,
        {
          callbackFrom: '2027-01-04T12:00',
          callbackUntil: '2027-01-04T08:00',
          callbackTime: null,
        },
      ],
      [
        'a date that does not exist',
        LEAD_ID,
        {
          callbackFrom: '2027-02-31T08:00',
          callbackUntil: null,
          callbackTime: null,
        },
      ],
      ['setting a fit issue', LEAD_ID, { fitIssue: 'outside_area' }],
      ['a bad urgency', LEAD_ID, { urgency: 'asap' }],
      ['a non-uuid service', LEAD_ID, { serviceId: 'svc_1' }],
    ])('400 for %s', async (_label, id, body) => {
      const res = await request(app).patch(`/api/leads/${id}`).send(body)
      expect(res.status).toBe(400)
      expect(leads.updateLeadForOrg).not.toHaveBeenCalled()
    })

    it('can clear the fit flag and send the callback window together', async () => {
      const window = {
        callbackFrom: '2027-01-04T08:00',
        callbackUntil: '2027-01-04T12:00',
        callbackTime: null,
      }
      const res = await request(app)
        .patch(`/api/leads/${LEAD_ID}`)
        .send({ fitIssue: null, ...window })
      expect(res.status).toBe(200)
      expect(leads.updateLeadForOrg).toHaveBeenCalledWith('org_1', LEAD_ID, {
        fitIssue: null,
        ...window,
      })
    })

    it("404 for another organization's lead", async () => {
      leads.updateLeadForOrg.mockRejectedValue(
        new HttpError(404, 'Lead not found'),
      )
      const res = await request(app)
        .patch(`/api/leads/${LEAD_ID}`)
        .send({ status: 'won' })
      expect(res.status).toBe(404)
    })
  })

  describe('POST /api/leads', () => {
    it('creates in the SESSION organization, not the one in the body', async () => {
      const res = await request(app)
        .post('/api/leads')
        .send({ ...leadInput, organizationId: 'org_x', status: 'won' })
      expect(res.status).toBe(201)
      expect(leads.createLeadForOrg).toHaveBeenCalledWith('org_1', leadInput)
    })

    it.each([
      ['no phone', { ...leadInput, callerPhone: '' }],
      ['a foreign phone', { ...leadInput, callerPhone: '212 555-0001' }],
      [
        'a name that is too long',
        { ...leadInput, callerName: 'a'.repeat(121) },
      ],
    ])('400 for %s', async (_label, body) => {
      const res = await request(app).post('/api/leads').send(body)
      expect(res.status).toBe(400)
      expect(leads.createLeadForOrg).not.toHaveBeenCalled()
    })
  })

  describe('POST /api/leads/draft', () => {
    it('returns the draft and saves nothing', async () => {
      const res = await request(app)
        .post('/api/leads/draft')
        .send({ text: ' Marie à Laval ' })
      expect(res.status).toBe(200)
      expect(res.body).toEqual(draft)
      expect(drafts.draftLeadForOrg).toHaveBeenCalledWith(
        'org_1',
        'Marie à Laval',
      )
      expect(leads.createLeadForOrg).not.toHaveBeenCalled()
    })

    it.each([
      ['an empty text', { text: '  ' }],
      ['a text that is too long', { text: 'a'.repeat(2001) }],
    ])('400 for %s', async (_label, body) => {
      const res = await request(app).post('/api/leads/draft').send(body)
      expect(res.status).toBe(400)
      expect(drafts.draftLeadForOrg).not.toHaveBeenCalled()
    })
  })

  describe('DELETE /api/leads/:leadId', () => {
    it('deletes within the SESSION organization', async () => {
      const res = await request(app).delete(`/api/leads/${LEAD_ID}`)
      expect(res.status).toBe(204)
      expect(leads.deleteLead).toHaveBeenCalledWith('org_1', LEAD_ID)
    })

    it('403 for a member who is not the owner', async () => {
      orgService.getMembershipForUser.mockResolvedValue({
        id: 'org_1',
        name: 'Rénovations Tremblay',
        role: 'member',
      })
      const res = await request(app).delete(`/api/leads/${LEAD_ID}`)
      expect(res.status).toBe(403)
      expect(leads.deleteLead).not.toHaveBeenCalled()
    })

    it('400 for a non-uuid id', async () => {
      const res = await request(app).delete('/api/leads/not-a-uuid')
      expect(res.status).toBe(400)
    })
  })

  it('400 for an id that is not a uuid', async () => {
    const res = await request(app).get('/api/leads/not-a-uuid')
    expect(res.status).toBe(400)
  })

  it('looks the lead up within the SESSION organization', async () => {
    const res = await request(app).get(`/api/leads/${LEAD_ID}`)
    expect(res.status).toBe(200)
    expect(res.body).toEqual(leadResponse)
    expect(leads.getLeadForOrg).toHaveBeenCalledWith('org_1', LEAD_ID)
  })

  it("404 for another organization's lead", async () => {
    leads.getLeadForOrg.mockRejectedValue(new HttpError(404, 'Lead not found'))
    const res = await request(app).get(`/api/leads/${LEAD_ID}`)
    expect(res.status).toBe(404)
  })

  it('streams the voicemail audio without exposing Twilio', async () => {
    twilio.fetchRecordingAudio.mockResolvedValue(
      new Response(new Uint8Array([1, 2, 3]), {
        headers: { 'content-length': '3' },
      }),
    )
    const res = await request(app)
      .get(`/api/leads/${LEAD_ID}/voicemail`)
      .buffer(true)
    expect(res.status).toBe(200)
    expect(res.headers['content-type']).toBe('audio/mpeg')
    expect(res.headers['cache-control']).toBe('private, no-store')
    expect(res.headers['cross-origin-resource-policy']).toBe('same-site')
    expect(leads.getVoicemailSid).toHaveBeenCalledWith('org_1', LEAD_ID)
    expect(twilio.fetchRecordingAudio).toHaveBeenCalledWith('RE1')
  })

  it('404 when the lead has no voicemail', async () => {
    leads.getVoicemailSid.mockRejectedValue(new HttpError(404, 'No voicemail'))
    const res = await request(app).get(`/api/leads/${LEAD_ID}/voicemail`)
    expect(res.status).toBe(404)
    expect(twilio.fetchRecordingAudio).not.toHaveBeenCalled()
  })
})
