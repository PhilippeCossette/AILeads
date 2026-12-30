import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import app from '../app.js'
import type { LeadResponse } from '../contracts/lead.js'
import { HttpError } from '../lib/http-error.js'
import { encodeLeadCursor } from '../lib/lead-cursor.js'
import * as leadService from '../services/lead.service.js'
import * as organizationService from '../services/organization.service.js'
import * as twilioService from '../services/twilio.service.js'
import { mockLoggedIn } from '../test/session.js'

vi.mock('../services/organization.service.js')
vi.mock('../services/lead.service.js')
vi.mock('../services/twilio.service.js')
const orgService = vi.mocked(organizationService)
const leads = vi.mocked(leadService)
const twilio = vi.mocked(twilioService)

const LEAD_ID = '6f1c1f0e-8d8a-4f3e-9f0a-2b1c3d4e5f60'

const CALL_ID = '0b7a3c52-5a0e-4a53-8a3e-6f0a4d1c2b3e'

const leadResponse: LeadResponse = {
  id: LEAD_ID,
  callerPhone: '+15145550001',
  callerName: 'Marie Tremblay',
  address: 'Laval',
  jobDescription: "fuite sous l'évier",
  callbackTime: 'ce soir',
  urgent: true,
  safetyFlag: false,
  intakeStatus: 'completed',
  status: 'new',
  hasVoicemail: true,
  voicemailDurationSeconds: 12,
  voicemailTranscript: "Bonjour, c'est Marie",
  createdAt: '2026-12-20T00:00:00.000Z',
  messages: [],
  calls: [],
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
      byStatus: { new: 1, contacted: 1, won: 1, lost: 0 },
    })
    leads.updateLeadStatus.mockResolvedValue({ ...leadResponse, status: 'won' })
    leads.deleteLead.mockResolvedValue()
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
      request(app).get(`/api/leads/${LEAD_ID}/calls/${CALL_ID}/recording`),
    ])
    expect(responses.map((r) => r.status)).toEqual([
      401, 401, 401, 401, 401, 401,
    ])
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
      expect(leads.updateLeadStatus).toHaveBeenCalledWith(
        'org_1',
        LEAD_ID,
        'won',
      )
    })

    it.each([
      ['a bad status', LEAD_ID, { status: 'archived' }],
      ['an empty body', LEAD_ID, {}],
      ['a non-uuid id', 'not-a-uuid', { status: 'won' }],
    ])('400 for %s', async (_label, id, body) => {
      const res = await request(app).patch(`/api/leads/${id}`).send(body)
      expect(res.status).toBe(400)
      expect(leads.updateLeadStatus).not.toHaveBeenCalled()
    })

    it("404 for another organization's lead", async () => {
      leads.updateLeadStatus.mockRejectedValue(
        new HttpError(404, 'Lead not found'),
      )
      const res = await request(app)
        .patch(`/api/leads/${LEAD_ID}`)
        .send({ status: 'won' })
      expect(res.status).toBe(404)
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

  it('streams a call recording of a lead of the SESSION organization', async () => {
    leads.getCallRecordingSid.mockResolvedValue('RE2')
    twilio.fetchRecordingAudio.mockResolvedValue(new Response('mp3'))
    const res = await request(app).get(
      `/api/leads/${LEAD_ID}/calls/${CALL_ID}/recording`,
    )
    expect(res.status).toBe(200)
    expect(leads.getCallRecordingSid).toHaveBeenCalledWith(
      'org_1',
      LEAD_ID,
      CALL_ID,
    )
    expect(twilio.fetchRecordingAudio).toHaveBeenCalledWith('RE2')
  })

  it("404 for another organization's call recording", async () => {
    leads.getCallRecordingSid.mockRejectedValue(
      new HttpError(404, 'Lead not found'),
    )
    const res = await request(app).get(
      `/api/leads/${LEAD_ID}/calls/${CALL_ID}/recording`,
    )
    expect(res.status).toBe(404)
    expect(twilio.fetchRecordingAudio).not.toHaveBeenCalled()
  })

  it('404 when the lead has no voicemail', async () => {
    leads.getVoicemailSid.mockRejectedValue(new HttpError(404, 'No voicemail'))
    const res = await request(app).get(`/api/leads/${LEAD_ID}/voicemail`)
    expect(res.status).toBe(404)
    expect(twilio.fetchRecordingAudio).not.toHaveBeenCalled()
  })
})
