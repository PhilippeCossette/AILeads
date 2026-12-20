import request from 'supertest'
import twilio from 'twilio'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import app from '../app.js'
import * as intakeService from '../services/intake.service.js'

vi.mock('../services/intake.service.js')
const intake = vi.mocked(intakeService)

// Same values as vitest.config.ts.
const AUTH_TOKEN = 'test-twilio-token'
const PUBLIC_API_URL = 'https://api.test'

function signedPost(path: string, params: Record<string, string>) {
  const signature = twilio.getExpectedTwilioSignature(
    AUTH_TOKEN,
    `${PUBLIC_API_URL}${path}`,
    params,
  )
  return request(app)
    .post(path)
    .type('form')
    .set('X-Twilio-Signature', signature)
    .send(params)
}

const voiceParams = {
  CallSid: 'CA123',
  From: '+15145550001',
  To: '+15145559999',
  CallStatus: 'ringing', // extra fields are signed too
}

describe('/api/twilio', () => {
  beforeEach(() => {
    intake.handleMissedCall.mockResolvedValue(
      '<Response><Say>Bonjour</Say></Response>',
    )
    intake.handleInboundSms.mockResolvedValue()
    intake.handleRecording.mockResolvedValue()
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  describe('signature', () => {
    it('403 without a signature', async () => {
      const res = await request(app)
        .post('/api/twilio/voice')
        .type('form')
        .send(voiceParams)
      expect(res.status).toBe(403)
      expect(intake.handleMissedCall).not.toHaveBeenCalled()
    })

    it('403 when the body was changed after signing', async () => {
      const signature = twilio.getExpectedTwilioSignature(
        AUTH_TOKEN,
        `${PUBLIC_API_URL}/api/twilio/voice`,
        voiceParams,
      )
      const res = await request(app)
        .post('/api/twilio/voice')
        .type('form')
        .set('X-Twilio-Signature', signature)
        .send({ ...voiceParams, To: '+15145558888' })
      expect(res.status).toBe(403)
      expect(intake.handleMissedCall).not.toHaveBeenCalled()
    })
  })

  it('voice: answers with the TwiML from the intake service', async () => {
    const res = await signedPost('/api/twilio/voice', voiceParams)
    expect(res.status).toBe(200)
    expect(res.type).toBe('text/xml')
    expect(res.text).toContain('<Say>Bonjour</Say>')
    expect(intake.handleMissedCall).toHaveBeenCalledWith({
      CallSid: 'CA123',
      From: '+15145550001',
      To: '+15145559999',
    })
  })

  it('voice: 400 when a required field is missing', async () => {
    const res = await signedPost('/api/twilio/voice', { From: '+15145550001' })
    expect(res.status).toBe(400)
  })

  it('voicemail-done: hangs up', async () => {
    const res = await signedPost('/api/twilio/voicemail-done', {
      CallSid: 'CA1',
    })
    expect(res.status).toBe(200)
    expect(res.text).toContain('<Hangup/>')
  })

  it('recording: passes the parsed recording', async () => {
    const res = await signedPost('/api/twilio/recording', {
      CallSid: 'CA123',
      RecordingSid: 'RE1',
      RecordingStatus: 'completed',
      RecordingDuration: '14',
    })
    expect(res.status).toBe(204)
    expect(intake.handleRecording).toHaveBeenCalledWith({
      CallSid: 'CA123',
      RecordingSid: 'RE1',
      RecordingStatus: 'completed',
      RecordingDuration: 14,
    })
  })

  it('sms: stores through the intake service and answers empty TwiML', async () => {
    const res = await signedPost('/api/twilio/sms', {
      MessageSid: 'SM1',
      From: '+15145550001',
      To: '+15145559999',
      Body: 'Bonjour',
    })
    expect(res.status).toBe(200)
    expect(res.type).toBe('text/xml')
    expect(res.text).toContain('<Response/>')
    expect(intake.handleInboundSms).toHaveBeenCalledWith({
      MessageSid: 'SM1',
      From: '+15145550001',
      To: '+15145559999',
      Body: 'Bonjour',
    })
  })
})
