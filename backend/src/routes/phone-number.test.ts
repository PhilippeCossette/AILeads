import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import app from '../app.js'
import type { PhoneNumberResponse } from '../contracts/phone-number.js'
import { HttpError } from '../lib/http-error.js'
import * as alertPhoneService from '../services/alert-phone.service.js'
import * as greetingService from '../services/greeting.service.js'
import * as organizationService from '../services/organization.service.js'
import * as phoneNumberService from '../services/phone-number.service.js'
import { mockLoggedIn } from '../test/session.js'

vi.mock('../services/organization.service.js')
vi.mock('../services/phone-number.service.js')
vi.mock('../services/alert-phone.service.js')
vi.mock('../services/greeting.service.js')
const orgService = vi.mocked(organizationService)
const phoneService = vi.mocked(phoneNumberService)
const alertService = vi.mocked(alertPhoneService)
const greeting = vi.mocked(greetingService)

const settings: PhoneNumberResponse = {
  phoneNumber: { e164: '+15145559999', createdAt: '2026-12-20T00:00:00.000Z' },
  alertPhone: { e164: '+15145550001', verified: true },
  voicemailGreeting: null,
  defaultVoicemailGreeting: 'Bonjour, vous avez joint Rénovations Tremblay.',
  greetingRecordingId: null,
}

function loggedInAs(role: 'owner' | 'member') {
  mockLoggedIn('user_1')
  orgService.getMembershipForUser.mockResolvedValue({
    id: 'org_1',
    name: 'Rénovations Tremblay',
    role,
  })
}

describe('/api/phone-number', () => {
  beforeEach(() => {
    orgService.getMembershipForUser.mockResolvedValue(null)
    phoneService.getPhoneNumberSettings.mockResolvedValue(settings)
    phoneService.provisionPhoneNumber.mockResolvedValue(settings)
    phoneService.setVoicemailGreeting.mockResolvedValue(settings)
    alertService.requestAlertPhoneCode.mockResolvedValue()
    alertService.verifyAlertPhoneCode.mockResolvedValue(settings)
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('401 without a session', async () => {
    const res = await request(app).get('/api/phone-number')
    expect(res.status).toBe(401)
  })

  it('404 without an organization', async () => {
    mockLoggedIn('user_1')
    const res = await request(app).get('/api/phone-number')
    expect(res.status).toBe(404)
  })

  it('GET returns the settings of the SESSION organization', async () => {
    loggedInAs('member')
    const res = await request(app).get('/api/phone-number')
    expect(res.status).toBe(200)
    expect(res.body).toEqual(settings)
    expect(phoneService.getPhoneNumberSettings).toHaveBeenCalledWith('org_1')
  })

  describe('POST / (buy a number)', () => {
    it('403 for a non-owner', async () => {
      loggedInAs('member')
      const res = await request(app)
        .post('/api/phone-number')
        .send({ areaCode: '514' })
      expect(res.status).toBe(403)
      expect(phoneService.provisionPhoneNumber).not.toHaveBeenCalled()
    })

    it('400 for an area code outside Quebec', async () => {
      loggedInAs('owner')
      const res = await request(app)
        .post('/api/phone-number')
        .send({ areaCode: '416' })
      expect(res.status).toBe(400)
    })

    it('201 for the session organization, ignoring ids in the body', async () => {
      loggedInAs('owner')
      const res = await request(app)
        .post('/api/phone-number')
        .send({ areaCode: '438', organizationId: 'org_x' })
      expect(res.status).toBe(201)
      expect(phoneService.provisionPhoneNumber).toHaveBeenCalledWith(
        'org_1',
        '438',
      )
    })

    it('passes service errors through (409 already has a number)', async () => {
      loggedInAs('owner')
      phoneService.provisionPhoneNumber.mockRejectedValue(
        new HttpError(409, 'This organization already has a phone number'),
      )
      const res = await request(app)
        .post('/api/phone-number')
        .send({ areaCode: '514' })
      expect(res.status).toBe(409)
    })
  })

  describe('alert phone', () => {
    it('sends a code for the session organization', async () => {
      loggedInAs('owner')
      const res = await request(app)
        .post('/api/phone-number/alert-phone')
        .send({ phone: '514 555-0001' })
      expect(res.status).toBe(204)
      expect(alertService.requestAlertPhoneCode).toHaveBeenCalledWith(
        'org_1',
        '514 555-0001',
      )
    })

    it('400 for a code that is not 6 digits', async () => {
      loggedInAs('owner')
      const res = await request(app)
        .post('/api/phone-number/alert-phone/verify')
        .send({ code: '12ab' })
      expect(res.status).toBe(400)
      expect(alertService.verifyAlertPhoneCode).not.toHaveBeenCalled()
    })

    it('verifies a 6-digit code', async () => {
      loggedInAs('owner')
      const res = await request(app)
        .post('/api/phone-number/alert-phone/verify')
        .send({ code: '123456' })
      expect(res.status).toBe(200)
      expect(alertService.verifyAlertPhoneCode).toHaveBeenCalledWith(
        'org_1',
        '123456',
      )
    })
  })

  describe('PUT /voicemail-greeting', () => {
    it('saves a trimmed greeting', async () => {
      loggedInAs('owner')
      const res = await request(app)
        .put('/api/phone-number/voicemail-greeting')
        .send({ greeting: '  Bonjour!  ' })
      expect(res.status).toBe(200)
      expect(phoneService.setVoicemailGreeting).toHaveBeenCalledWith(
        'org_1',
        'Bonjour!',
      )
    })

    it('resets to the default with null', async () => {
      loggedInAs('owner')
      await request(app)
        .put('/api/phone-number/voicemail-greeting')
        .send({ greeting: null })
      expect(phoneService.setVoicemailGreeting).toHaveBeenCalledWith(
        'org_1',
        null,
      )
    })

    it.each([
      ['empty', '   '],
      ['too long', 'a'.repeat(501)],
    ])('400 when %s', async (_label, greeting) => {
      loggedInAs('owner')
      const res = await request(app)
        .put('/api/phone-number/voicemail-greeting')
        .send({ greeting })
      expect(res.status).toBe(400)
      expect(phoneService.setVoicemailGreeting).not.toHaveBeenCalled()
    })
  })

  describe('/greeting-recording', () => {
    const url = '/api/phone-number/greeting-recording'

    it('calls the owner of the SESSION organization', async () => {
      loggedInAs('owner')
      const res = await request(app).post(url)
      expect(res.status).toBe(204)
      expect(greeting.callToRecordGreeting).toHaveBeenCalledWith('org_1')
    })
    it('403 for a non-owner', async () => {
      loggedInAs('member')
      expect((await request(app).post(url)).status).toBe(403)
      expect((await request(app).delete(url)).status).toBe(403)
      expect(greeting.callToRecordGreeting).not.toHaveBeenCalled()
      expect(greeting.deleteGreetingRecording).not.toHaveBeenCalled()
    })
    it('401 without a session', async () => {
      expect((await request(app).get(url)).status).toBe(401)
    })
    it('deletes it and returns the settings', async () => {
      loggedInAs('owner')
      greeting.deleteGreetingRecording.mockResolvedValue(settings)
      const res = await request(app).delete(url)
      expect(res.status).toBe(200)
      expect(greeting.deleteGreetingRecording).toHaveBeenCalledWith('org_1')
    })
  })
})
