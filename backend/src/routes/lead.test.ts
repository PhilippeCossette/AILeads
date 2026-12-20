import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import app from '../app.js'
import type { LeadResponse } from '../contracts/lead.js'
import { HttpError } from '../lib/http-error.js'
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
  createdAt: '2026-12-20T00:00:00.000Z',
  messages: [],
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
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('401 without a session', async () => {
    vi.restoreAllMocks()
    const res = await request(app).get(`/api/leads/${LEAD_ID}`)
    expect(res.status).toBe(401)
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
