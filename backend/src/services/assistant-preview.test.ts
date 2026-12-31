// The preview runs the real rules against a real (in-memory) Postgres, with
// the model mocked. Nothing may be saved or sent.
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('../db/index.js', async () => ({
  db: await (await import('../test/db.js')).createTestDb(),
}))
vi.mock('./intake-ai.service.js', () => ({ runGuardedIntakeTurn: vi.fn() }))

import { db } from '../db/index.js'
import { businessService, lead, organization } from '../db/schema.js'
import { smsFr } from '../lib/i18n/sms.fr.js'
import { getFirstMessage, previewTurn } from './assistant-preview.service.js'
import { runGuardedIntakeTurn } from './intake-ai.service.js'

const ai = vi.mocked(runGuardedIntakeTurn)

const turn = {
  reply: 'Une fuite, je comprends. Votre nom?',
  callerName: null,
  address: 'Longueuil',
  city: 'Longueuil',
  jobDescription: 'fuite sous l’évier',
  callbackFrom: '2027-01-04T12:00',
  callbackUntil: '2027-01-04T17:00',
  callbackNote: null,
  urgency: 'today' as const,
  serviceRef: 's1',
  serviceMatch: 'offered' as const,
  questions: [{ text: 'Est-ce le joint?', answer: 'cannot_answer' as const }],
  flag: null,
  complete: false,
}

beforeEach(async () => {
  ai.mockReset()
  await db.delete(organization)
  await db.insert(organization).values({
    id: 'o',
    name: 'Plomberie Gagnon',
    serviceCities: ['Laval'],
  })
  await db.insert(businessService).values({
    organizationId: 'o',
    sortOrder: 0,
    name: 'Réparation de fuite',
  })
})

describe('previewTurn', () => {
  it('returns the reply and what the lead would hold, and saves nothing', async () => {
    ai.mockResolvedValue({ turn, refusals: [] })
    const out = await previewTurn('o', {
      messages: [{ direction: 'inbound', body: "J'ai une fuite à Longueuil" }],
    })
    expect(out.reply).toBe(
      `${smsFr.fitNotice({ businessName: 'Plomberie Gagnon' })}\n${turn.reply}`,
    )
    expect(out.closing).toBe(false)
    expect(out.fields).toMatchObject({
      address: 'Longueuil',
      urgency: 'today',
      serviceName: 'Réparation de fuite',
      fitIssue: 'outside_area',
      openQuestions: ['Est-ce le joint?'],
    })
    expect(out.fields.callbackTime).toContain('4 janvier')
    expect(await db.select().from(lead)).toEqual([])

    // The model saw our first SMS, then the client's text.
    const history = ai.mock.calls[0]?.[1]
    expect(history?.[0]).toEqual({
      direction: 'outbound',
      body: smsFr.firstMessage({ businessName: 'Plomberie Gagnon' }),
    })
  })

  it('a danger word gets the 911 sentence, whatever the model says', async () => {
    ai.mockResolvedValue({ turn, refusals: [] })
    const out = await previewTurn('o', {
      messages: [{ direction: 'inbound', body: 'Ça sent le gaz chez nous' }],
    })
    expect(out.reply.startsWith(smsFr.emergencyPrefix)).toBe(true)
    expect(out.fields.urgency).toBe('emergency')
  })

  it('the fallback SMS when the model cannot be used', async () => {
    ai.mockResolvedValue(null)
    const out = await previewTurn('o', {
      messages: [{ direction: 'inbound', body: 'Allo' }],
    })
    expect(out.reply).toBe(
      smsFr.aiFallback({ businessName: 'Plomberie Gagnon' }),
    )
  })
})

describe('getFirstMessage', () => {
  it('is the SMS a caller gets after a missed call', async () => {
    await expect(getFirstMessage('o')).resolves.toEqual({
      firstMessage: smsFr.firstMessage({ businessName: 'Plomberie Gagnon' }),
    })
  })
})
