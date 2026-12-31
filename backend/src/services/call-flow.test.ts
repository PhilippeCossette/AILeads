// A customer's missed call, against a real (in-memory) Postgres: who texts the
// caller, when, and the 911 warning.
import { eq } from 'drizzle-orm'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../db/index.js', async () => ({
  db: await (await import('../test/db.js')).createTestDb(),
}))
vi.mock('./twilio.service.js', async (original) => ({
  ...(await original<object>()),
  sendSms: vi.fn(),
  deleteRecording: vi.fn(),
  updateNumberWebhooks: vi.fn(),
}))
vi.mock('./intake-ai.service.js', () => ({ runGuardedIntakeTurn: vi.fn() }))
vi.mock('./call-analysis.service.js', () => ({ analyzeTranscript: vi.fn() }))
vi.mock('./transcript-cleanup.service.js', () => ({ cleanTranscript: vi.fn() }))

import { db } from '../db/index.js'
import { lead, organization, phoneCall, phoneNumber } from '../db/schema.js'
import { smsFr } from '../lib/i18n/sms.fr.js'
import { analyzeTranscript } from './call-analysis.service.js'
import type { CallAnalysis } from './call-analysis.service.js'
import { handleCallStatus, handleIncomingCall } from './call-flow.service.js'
import { sendDueFirstSms } from './first-sms.service.js'
import { syncNumberWebhooks } from './phone-number.service.js'
import { cleanTranscript } from './transcript-cleanup.service.js'
import * as twilioService from './twilio.service.js'
import { processVoicemail } from './voicemail.service.js'

const twilio = vi.mocked(twilioService)
const analyze = vi.mocked(analyzeTranscript)
const cleanup = vi.mocked(cleanTranscript)
const NUMBER = '+15140000000'
const CELL = '+14385550002'
const CUSTOMER = '+15145550001'
const FIRST_SMS = smsFr.firstMessage({ businessName: 'Tremblay' })
const DANGER = 'Il y a de la fumée qui sort de la prise.'

const complete: CallAnalysis = {
  callerName: 'Marie',
  address: 'Laval',
  jobDescription: 'fuite sous l’évier',
  callbackTime: 'demain matin',
  callbackFrom: null,
  callbackUntil: null,
  urgency: null,
  serviceId: null,
  fitIssue: null,
}
const partial: CallAnalysis = {
  callerName: null,
  address: null,
  jobDescription: 'fuite',
  callbackTime: null,
  callbackFrom: null,
  callbackUntil: null,
  urgency: null,
  serviceId: null,
  fitIssue: null,
}

let sid = 0
const call = (CallSid: string) =>
  handleIncomingCall({ CallSid, From: CUSTOMER, To: NUMBER })
const hangUp = (CallSid: string) =>
  handleCallStatus({ CallSid, CallStatus: 'completed' })
const voicemail = async (
  CallSid: string,
  transcript: string,
  analysis: CallAnalysis,
) => {
  await db
    .update(phoneCall)
    .set({ transcript })
    .where(eq(phoneCall.callSid, CallSid))
  analyze.mockResolvedValueOnce(analysis)
  await processVoicemail(CallSid)
}
// Runs the first SMS sweep as if `ms` had passed.
const sweepAfter = (ms: number) => sendDueFirstSms(new Date(Date.now() + ms))
const textsTo = (phone: string) =>
  twilio.sendSms.mock.calls
    .filter((sent) => sent[1] === phone)
    .map((sent) => sent[2])
const leads = () => db.select().from(lead)

beforeEach(async () => {
  vi.resetAllMocks()
  twilio.sendSms.mockImplementation(() => Promise.resolve(`OUT${sid++}`))
  cleanup.mockResolvedValue(null)
  await db.delete(organization)
  await db.insert(organization).values({
    id: 'o',
    name: 'Tremblay',
    alertPhone: CELL,
    alertPhoneVerifiedAt: new Date(),
  })
  await db
    .insert(phoneNumber)
    .values({ organizationId: 'o', e164: NUMBER, twilioSid: 'PN1' })
})

describe('the voicemail call', () => {
  it('tells the transcription to expect the business name and its cities', async () => {
    await db
      .update(organization)
      .set({ trade: 'Plombier', serviceCities: ['Blainville'] })
    const xml = await call('CA1')
    expect(xml).toMatch(/hints="Tremblay, Plombier, Blainville, Laval, /)
  })
})

describe('after a voicemail', () => {
  it('reads the cleaned transcript, and keeps both', async () => {
    await call('CA1')
    cleanup.mockResolvedValueOnce('Marie à Blainville, fuite.')
    await voicemail('CA1', 'marie a blanc ville fuite', complete)
    expect(analyze.mock.calls[0]?.[0]).toBe('Marie à Blainville, fuite.')
    expect(await leads()).toMatchObject([
      {
        voicemailTranscript: 'marie a blanc ville fuite',
        voicemailTranscriptClean: 'Marie à Blainville, fuite.',
      },
    ])
  })

  it('a danger word the cleanup dropped still gets the 911 warning', async () => {
    await call('CA1')
    cleanup.mockResolvedValueOnce('Il y a quelque chose à la prise.')
    await voicemail('CA1', DANGER, complete)
    expect(textsTo(CUSTOMER)).toEqual([smsFr.emergencyPrefix])
  })

  it('everything said: no text to the caller, summary to him', async () => {
    await call('CA1')
    await hangUp('CA1')
    await voicemail('CA1', 'Marie à Laval…', complete)
    expect(textsTo(CUSTOMER)).toEqual([])
    expect(textsTo(CELL)).toHaveLength(1)
    expect(await leads()).toMatchObject([
      { intakeStatus: 'completed', firstSmsDueAt: null },
    ])
    await sweepAfter(10 * 60_000)
    expect(textsTo(CUSTOMER)).toEqual([])
  })

  it('details missing: one text that asks only for them', async () => {
    await call('CA1')
    await voicemail('CA1', 'J’ai une fuite.', partial)
    expect(textsTo(CUSTOMER)).toEqual([
      smsFr.missingDetails({
        businessName: 'Tremblay',
        missing: ['callerName', 'address', 'callbackTime'],
      }),
    ])
    await sweepAfter(10 * 60_000)
    expect(textsTo(CUSTOMER)).toHaveLength(1)
  })

  it('danger word, everything said: the 911 warning alone', async () => {
    await call('CA1')
    await voicemail('CA1', DANGER, complete)
    expect(textsTo(CUSTOMER)).toEqual([smsFr.emergencyPrefix])
    expect(await leads()).toMatchObject([{ urgent: true, safetyFlag: true }])
  })

  it('danger word after the standard first SMS: still the 911 warning', async () => {
    await call('CA1')
    await hangUp('CA1')
    await sweepAfter(60_000)
    expect(textsTo(CUSTOMER)).toEqual([FIRST_SMS])
    await voicemail('CA1', DANGER, partial)
    // No second round of questions: the conversation asks for them.
    expect(textsTo(CUSTOMER)).toEqual([FIRST_SMS, smsFr.emergencyPrefix])
  })

  it('no danger word after the standard first SMS: no second text', async () => {
    await call('CA1')
    await hangUp('CA1')
    await sweepAfter(60_000)
    await voicemail('CA1', 'J’ai une fuite.', partial)
    expect(textsTo(CUSTOMER)).toEqual([FIRST_SMS])
  })

  it('calls back during the conversation with a danger word: 911 warning', async () => {
    await call('CA1')
    await hangUp('CA1')
    await sweepAfter(60_000)
    await call('CA2')
    expect(await leads()).toMatchObject([{ callSid: 'CA2' }])
    await voicemail('CA2', DANGER, partial)
    expect(textsTo(CUSTOMER)).toEqual([FIRST_SMS, smsFr.emergencyPrefix])
    expect(await leads()).toMatchObject([{ urgent: true, safetyFlag: true }])
  })
})

describe('no voicemail', () => {
  it('the standard first SMS goes out once, 30 s after hanging up', async () => {
    await call('CA1')
    await hangUp('CA1')
    expect(await sweepAfter(0)).toBe(0)
    expect(await sweepAfter(31_000)).toBe(1)
    await sweepAfter(10 * 60_000)
    expect(textsTo(CUSTOMER)).toEqual([FIRST_SMS])
  })

  it('without the call-ended webhook, the 5-minute safety net still texts', async () => {
    await call('CA1')
    expect(await sweepAfter(60_000)).toBe(0)
    expect(await sweepAfter(5 * 60_000 + 1_000)).toBe(1)
  })
})

describe('syncNumberWebhooks', () => {
  it('updates every number, even when one fails', async () => {
    await db.insert(organization).values({ id: 'o2', name: 'Autre' })
    await db
      .insert(phoneNumber)
      .values({ organizationId: 'o2', e164: '+15140000001', twilioSid: 'PN2' })
    twilio.updateNumberWebhooks.mockImplementation((numberSid) =>
      numberSid === 'PN1'
        ? Promise.reject(new Error('released'))
        : Promise.resolve(),
    )
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    expect(await syncNumberWebhooks()).toBe(1)
    expect(
      twilio.updateNumberWebhooks.mock.calls.map((c) => c[0]).sort(),
    ).toEqual(['PN1', 'PN2'])
  })
})
