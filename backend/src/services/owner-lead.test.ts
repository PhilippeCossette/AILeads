// Leads added by the handyman, against a real (in-memory) Postgres.
import { eq } from 'drizzle-orm'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../db/index.js', async () => ({
  db: await (await import('../test/db.js')).createTestDb(),
}))
vi.mock('./twilio.service.js', async (original) => ({
  ...(await original<object>()),
  sendSms: vi.fn(),
  deleteRecording: vi.fn(),
}))
vi.mock('./lead-draft.service.js', () => ({ extractLead: vi.fn() }))
vi.mock('./intake-ai.service.js', () => ({ runGuardedIntakeTurn: vi.fn() }))
vi.mock('./call-analysis.service.js', () => ({ analyzeTranscript: vi.fn() }))

import { db } from '../db/index.js'
import {
  businessService,
  lead,
  leadMessage,
  organization,
  ownerDraft,
  phoneCall,
  phoneNumber,
  smsOptOut,
} from '../db/schema.js'
import { handleCallStatus, handleIncomingCall } from './call-flow.service.js'
import { sendDueFirstSms } from './first-sms.service.js'
import { runGuardedIntakeTurn } from './intake-ai.service.js'
import { handleInboundSms, handleRecording } from './intake.service.js'
import { extractLead } from './lead-draft.service.js'
import type { LeadExtraction } from './lead-draft.service.js'
import { closeQuietLeads } from './lead-summary.service.js'
import { createLeadForOrg, updateLeadForOrg } from './lead.service.js'
import { handleOwnerMessage } from './owner-lead.service.js'
import * as twilioService from './twilio.service.js'
import { processDictation, processVoicemail } from './voicemail.service.js'

const twilio = vi.mocked(twilioService)
const extract = vi.mocked(extractLead)
const NUMBER = '+15140000000'
const CELL = '+14385550002'
const CUSTOMER = '+15145550001'
const org = { id: 'o', timezone: 'America/Toronto', number: NUMBER }

const nothing: LeadExtraction = {
  callerPhone: null,
  callerName: null,
  address: null,
  jobDescription: null,
  callbackTime: null,
  callbackFrom: null,
  callbackUntil: null,
  urgency: null,
  toCheck: [],
  newCustomer: false,
}
const marie: LeadExtraction = {
  ...nothing,
  callerPhone: CUSTOMER,
  callerName: 'Marie',
  address: 'Laval',
  jobDescription: 'fuite',
}
const input = {
  callerPhone: '514 555-0001',
  callerName: 'Marie',
  address: null,
  jobDescription: null,
  callbackFrom: null,
  callbackUntil: null,
  callbackTime: null,
  urgency: null,
  serviceId: null,
}

let sid = 0
const text = (extraction: LeadExtraction | null, body = 'texte') => {
  extract.mockResolvedValueOnce(extraction)
  return handleOwnerMessage(org, { sid: `SM${sid++}`, from: CELL, text: body })
}
const leads = () => db.select().from(lead)
const bodies = () => twilio.sendSms.mock.calls.map((call) => call[2])

beforeEach(async () => {
  vi.resetAllMocks()
  vi.mocked(runGuardedIntakeTurn).mockResolvedValue(null)
  twilio.sendSms.mockImplementation(() => Promise.resolve(`OUT${sid++}`))
  await db.delete(organization)
  await db.insert(organization).values({
    id: 'o',
    name: 'Tremblay',
    alertPhone: CELL,
    alertPhoneVerifiedAt: new Date(),
  })
  await db
    .insert(phoneNumber)
    .values({ organizationId: 'o', e164: NUMBER, twilioSid: 'PN' })
})

describe('by text', () => {
  it('creates the lead and confirms only to him', async () => {
    await text({ ...marie, toCheck: ['address'] })
    expect(await leads()).toMatchObject([
      {
        source: 'manual',
        status: 'contacted',
        intakeStatus: 'completed',
        callerPhone: CUSTOMER,
        firstSmsDueAt: null,
      },
    ])
    expect(twilio.sendSms).toHaveBeenCalledTimes(1)
    expect(twilio.sendSms.mock.lastCall?.slice(0, 2)).toEqual([NUMBER, CELL])
    expect(bodies()[0]).toContain(
      'Demande créée : Marie, (514) 555-0001, Laval, fuite.',
    )
    expect(bodies()[0]).toContain('Il manque : le moment du rappel.')
    expect(bodies()[0]).toContain('À vérifier : le secteur.')
  })

  it('asks for the number, then makes one lead from both texts', async () => {
    await text({ ...marie, callerPhone: null }, 'Marie à Laval')
    expect(await leads()).toHaveLength(0)
    expect(bodies()).toEqual(['Quel est le numéro de téléphone du client?'])
    await text(marie, '514 555-0001')
    expect(extract.mock.lastCall?.[2]).toEqual({
      text: 'Marie à Laval',
      savedAsLead: false,
    })
    expect(await leads()).toHaveLength(1)
  })

  it('number alone, then the next text completes the same lead', async () => {
    await text({ ...nothing, callerPhone: CUSTOMER })
    await text({ ...nothing, callerName: 'Marie', address: 'Laval' })
    expect(await leads()).toMatchObject([
      { callerPhone: CUSTOMER, callerName: 'Marie', address: 'Laval' },
    ])
    expect(bodies()[1]).toContain('Demande mise à jour')
    await text(nothing, 'merci')
    expect(twilio.sendSms).toHaveBeenCalledTimes(2)
  })

  it('another customer starts another lead', async () => {
    await text(marie)
    await text({ ...marie, callerPhone: '+15145550009', newCustomer: true })
    expect(await leads()).toHaveLength(2)
  })

  it('forgets a text after 30 minutes', async () => {
    await text({ ...marie, callerPhone: null })
    await db
      .update(ownerDraft)
      .set({ updatedAt: new Date(Date.now() - 31 * 60_000) })
    await text({ ...nothing, callerPhone: CUSTOMER })
    expect(extract.mock.lastCall?.[2]).toBeNull()
  })

  it('AI failure: says so and keeps what he sent before', async () => {
    await text({ ...marie, callerPhone: null }, 'Marie')
    await text(null)
    expect(bodies()[1]).toContain('/leads/new')
    await text(marie)
    expect(extract.mock.lastCall?.[2]?.text).toBe('Marie')
  })

  it('explains what to send when there is nothing to save', async () => {
    await text(nothing, 'ok')
    expect(bodies()[0]).toContain('Pour ajouter une demande')
    expect(await leads()).toHaveLength(0)
  })

  it('a Twilio retry, even at the same time, makes one lead', async () => {
    extract.mockResolvedValue(marie)
    const message = { sid: 'SAME', from: CELL, text: 'x' }
    await Promise.all([
      handleOwnerMessage(org, message),
      handleOwnerMessage(org, message),
    ])
    expect(await leads()).toHaveLength(1)
    expect(twilio.sendSms).toHaveBeenCalledTimes(1)
  })
})

describe('who is texting', () => {
  const sms = (From: string, Body = 'Marie') =>
    handleInboundSms({ MessageSid: `IN${sid++}`, From, To: NUMBER, Body })

  it('verified cell → lead for a customer', async () => {
    extract.mockResolvedValue(marie)
    await sms(CELL)
    await vi.waitFor(async () => expect(await leads()).toHaveLength(1))
    expect((await leads())[0]?.source).toBe('manual')
    expect(runGuardedIntakeTurn).not.toHaveBeenCalled()
  })

  it('unverified cell or anyone else → customer conversation', async () => {
    await sms(CUSTOMER)
    await db.update(organization).set({ alertPhoneVerifiedAt: null })
    await sms(CELL)
    await vi.waitFor(() =>
      expect(runGuardedIntakeTurn).toHaveBeenCalledTimes(2),
    )
    expect((await leads()).map((row) => row.source)).toEqual(['phone', 'phone'])
    expect(extract).not.toHaveBeenCalled()
  })

  it('ARRÊT from his cell still opts him out', async () => {
    await sms(CELL, 'ARRÊT')
    expect(await db.select().from(smsOptOut)).toHaveLength(1)
    expect(extract).not.toHaveBeenCalled()
  })

  it('a lead he adds does not cut the customer conversation', async () => {
    await sms(CUSTOMER)
    await createLeadForOrg('o', input)
    await sms(CUSTOMER, 'Laval')
    const conversation = (await leads()).filter((l) => l.source === 'phone')
    expect(conversation).toHaveLength(1)
    const received = await db
      .select()
      .from(leadMessage)
      .where(eq(leadMessage.direction, 'inbound'))
    expect(received.map((m) => m.leadId)).toEqual([
      conversation[0]?.id,
      conversation[0]?.id,
    ])
  })
})

describe('by phone', () => {
  const call = (CallSid: string, From = CELL) =>
    handleIncomingCall({ CallSid, From, To: NUMBER })
  const say = (transcript: string) => db.update(phoneCall).set({ transcript })

  it('his own call is a dictation: no greeting, no customer lead', async () => {
    const xml = await call('CA1')
    expect(xml).toContain('dictez votre demande')
    expect(xml).not.toContain('pas pu répondre')
    expect(await leads()).toHaveLength(0)

    await say('Marie à Laval')
    extract.mockResolvedValue(marie)
    await handleCallStatus({ CallSid: 'CA1', CallStatus: 'completed' })
    expect(await processDictation('CA1')).toBe(true)
    const [created] = await leads()
    expect(created?.source).toBe('manual')
    expect((await db.select().from(phoneCall))[0]?.leadId).toBe(created?.id)
    await processDictation('CA1')
    expect(await leads()).toHaveLength(1)

    // The recording itself is not kept, only the text.
    await handleRecording({
      CallSid: 'CA1',
      RecordingSid: 'RE1',
      RecordingStatus: 'completed',
      RecordingDuration: 20,
    })
    expect(twilio.deleteRecording).toHaveBeenCalledWith('RE1')
  })

  it('silence creates nothing, but he is told', async () => {
    await call('CA2')
    await processDictation('CA2')
    expect(await leads()).toHaveLength(0)
    expect(extract).not.toHaveBeenCalled()
    expect(bodies()[0]).toContain("Je n'ai pas pu lire")
  })

  it('a customer call is still a voicemail', async () => {
    expect(await call('CA3', CUSTOMER)).toContain('pas pu répondre')
    expect(await processDictation('CA3')).toBe(false)
    expect((await leads())[0]?.source).toBe('phone')
    await processVoicemail('CA3')
    expect(extract).not.toHaveBeenCalled()
  })
})

describe('in the app', () => {
  it('no timer ever touches a lead he adds', async () => {
    const created = await createLeadForOrg('o', input)
    expect(created).toMatchObject({
      source: 'manual',
      callerPhone: CUSTOMER,
      status: 'contacted',
    })
    const later = new Date(Date.now() + 24 * 60 * 60_000)
    expect(await sendDueFirstSms(later)).toBe(0)
    expect(await closeQuietLeads(later)).toBe(0)
    expect(twilio.sendSms).not.toHaveBeenCalled()
  })

  it('edits only the fields sent', async () => {
    const { id } = await createLeadForOrg('o', input)
    expect(await updateLeadForOrg('o', id, { address: 'Laval' })).toMatchObject(
      {
        address: 'Laval',
        callerName: 'Marie',
        callerPhone: CUSTOMER,
        status: 'contacted',
      },
    )
    expect(
      await updateLeadForOrg('o', id, { callerPhone: '4505550003' }),
    ).toMatchObject({ callerPhone: '+14505550003' })
  })

  it('saves a callback window as instants and a date label', async () => {
    const created = await createLeadForOrg('o', {
      ...input,
      callbackFrom: '2027-01-04T17:00',
      callbackUntil: '2027-01-04T23:59',
      urgency: 'today',
    })
    expect(created).toMatchObject({
      callbackFrom: '2027-01-04T17:00',
      callbackUntil: '2027-01-04T23:59',
      urgency: 'today',
      urgent: true,
    })
    expect(created.callbackTime).toMatch(
      /^lundi 4 janvier( 2027)?, après 17 h$/,
    )
    const [row] = await leads()
    expect(row?.callbackFrom?.toISOString()).toBe('2027-01-04T22:00:00.000Z')
    // A note replaces the window.
    const noted = await updateLeadForOrg('o', created.id, {
      callbackFrom: null,
      callbackUntil: null,
      callbackTime: "n'importe quand",
    })
    expect(noted).toMatchObject({
      callbackTime: "n'importe quand",
      callbackFrom: null,
    })
  })

  it('links only one of his own services', async () => {
    await db.insert(organization).values({ id: 'other', name: 'Autre' })
    const [mine] = await db
      .insert(businessService)
      .values({ organizationId: 'o', sortOrder: 0, name: 'Plomberie' })
      .returning()
    const [theirs] = await db
      .insert(businessService)
      .values({ organizationId: 'other', sortOrder: 0, name: 'Toiture' })
      .returning()
    const { id } = await createLeadForOrg('o', input)
    expect(
      await updateLeadForOrg('o', id, { serviceId: mine?.id ?? null }),
    ).toMatchObject({ serviceId: mine?.id, serviceName: 'Plomberie' })
    await expect(
      updateLeadForOrg('o', id, { serviceId: theirs?.id ?? null }),
    ).rejects.toMatchObject({ status: 400 })
    await expect(
      createLeadForOrg('o', { ...input, serviceId: theirs?.id ?? null }),
    ).rejects.toMatchObject({ status: 400 })
  })

  it("404 for another organization's lead, which stays unchanged", async () => {
    const { id } = await createLeadForOrg('o', input)
    await expect(
      updateLeadForOrg('other', id, { callerName: 'X' }),
    ).rejects.toMatchObject({ status: 404 })
    expect((await leads())[0]?.callerName).toBe('Marie')
  })

  it('409 for a new phone while the assistant is texting', async () => {
    const [open] = await db
      .insert(lead)
      .values({ organizationId: 'o', callerPhone: CUSTOMER })
      .returning()
    const id = open?.id ?? ''
    await expect(
      updateLeadForOrg('o', id, { callerPhone: '4505550003' }),
    ).rejects.toMatchObject({ status: 409 })
    expect(
      await updateLeadForOrg('o', id, { callerName: 'Paul' }),
    ).toMatchObject({ callerName: 'Paul', intakeStatus: 'in_progress' })
  })
})
