import request from 'supertest'
import twilio from 'twilio'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import app from '../app.js'
import * as answeredCallService from '../services/answered-call.service.js'
import * as callFlowService from '../services/call-flow.service.js'
import * as intakeService from '../services/intake.service.js'

vi.mock('../services/answered-call.service.js')
vi.mock('../services/call-flow.service.js')
vi.mock('../services/intake.service.js')
const callFlow = vi.mocked(callFlowService)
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
    callFlow.handleIncomingCall.mockResolvedValue(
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
      expect(callFlow.handleIncomingCall).not.toHaveBeenCalled()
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
      expect(callFlow.handleIncomingCall).not.toHaveBeenCalled()
    })
  })

  it('voice: answers with the TwiML from the call flow service', async () => {
    const res = await signedPost('/api/twilio/voice', voiceParams)
    expect(res.status).toBe(200)
    expect(res.type).toBe('text/xml')
    expect(res.text).toContain('<Say>Bonjour</Say>')
    expect(callFlow.handleIncomingCall).toHaveBeenCalledWith({
      CallSid: 'CA123',
      From: '+15145550001',
      To: '+15145559999',
    })
  })

  it('voice: 400 when a required field is missing', async () => {
    const res = await signedPost('/api/twilio/voice', { From: '+15145550001' })
    expect(res.status).toBe(400)
  })

  it('voice/consent: passes the key, or an empty one when none was pressed', async () => {
    callFlow.handleConsent.mockResolvedValue('<Response><Dial/></Response>')
    const pressed = await signedPost('/api/twilio/voice/consent', {
      CallSid: 'CA1',
      Digits: '9',
    })
    expect(pressed.text).toContain('<Dial/>')
    expect(callFlow.handleConsent).toHaveBeenLastCalledWith({
      CallSid: 'CA1',
      Digits: '9',
    })
    await signedPost('/api/twilio/voice/consent', { CallSid: 'CA1' })
    expect(callFlow.handleConsent).toHaveBeenLastCalledWith({
      CallSid: 'CA1',
      Digits: '',
    })
  })

  it('voice/answered-by: passes our call id and the result', async () => {
    const id = '6f1c1f0e-8d8a-4f3e-9f0a-2b1c3d4e5f60'
    const res = await signedPost(`/api/twilio/voice/answered-by/${id}`, {
      CallSid: 'CAleg',
      AnsweredBy: 'machine_start',
    })
    expect(res.status).toBe(204)
    expect(callFlow.handleAnsweredBy).toHaveBeenCalledWith(id, {
      CallSid: 'CAleg',
      AnsweredBy: 'machine_start',
    })
  })

  it('voice/answered-by: 400 when the call id is not a uuid', async () => {
    const res = await signedPost('/api/twilio/voice/answered-by/nope', {
      CallSid: 'CAleg',
    })
    expect(res.status).toBe(400)
  })

  it('voice/dial-result: answers with the TwiML', async () => {
    callFlow.handleDialResult.mockResolvedValue(
      '<Response><Hangup/></Response>',
    )
    const res = await signedPost('/api/twilio/voice/dial-result', {
      CallSid: 'CA1',
      DialCallStatus: 'no-answer',
    })
    expect(res.type).toBe('text/xml')
    expect(callFlow.handleDialResult).toHaveBeenCalledWith({
      CallSid: 'CA1',
      DialCallStatus: 'no-answer',
    })
  })

  it('voice/call-recording: passes our call id and the recording', async () => {
    const id = '6f1c1f0e-8d8a-4f3e-9f0a-2b1c3d4e5f60'
    const res = await signedPost(`/api/twilio/voice/call-recording/${id}`, {
      CallSid: 'CA1',
      RecordingSid: 'RE1',
      RecordingStatus: 'completed',
      RecordingDuration: '42',
    })
    expect(res.status).toBe(204)
    expect(answeredCallService.handleCallRecording).toHaveBeenCalledWith(
      id,
      expect.objectContaining({ RecordingSid: 'RE1', RecordingDuration: 42 }),
    )
  })

  it('voice/status: passes the call status', async () => {
    const res = await signedPost('/api/twilio/voice/status', {
      CallSid: 'CA1',
      CallStatus: 'completed',
    })
    expect(res.status).toBe(204)
    expect(callFlow.handleCallStatus).toHaveBeenCalledWith({
      CallSid: 'CA1',
      CallStatus: 'completed',
    })
  })

  it('403 on every call webhook without a signature', async () => {
    for (const path of [
      'voice/consent',
      'voice/answered-by/6f1c1f0e-8d8a-4f3e-9f0a-2b1c3d4e5f60',
      'voice/call-recording/6f1c1f0e-8d8a-4f3e-9f0a-2b1c3d4e5f60',
      'voice/dial-result',
      'voice/status',
    ]) {
      const res = await request(app)
        .post(`/api/twilio/${path}`)
        .type('form')
        .send({ CallSid: 'CA1' })
      expect(res.status).toBe(403)
    }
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
