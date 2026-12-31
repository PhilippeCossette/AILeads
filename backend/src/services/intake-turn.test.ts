import { describe, expect, it } from 'vitest'
import { smsFr } from '../lib/i18n/sms.fr.js'
import type { ProfileService } from './business-profile.js'
import type { IntakeTurn } from './intake-ai.service.js'
import { MAX_AI_TURNS, planTurn } from './intake-turn.js'
import type { LeadFields, TurnInput } from './intake-turn.js'

const business = { businessName: 'Rénovations Tremblay' }

const empty: LeadFields = {
  callerName: null,
  address: null,
  jobDescription: null,
  callbackTime: null,
  callbackFrom: null,
  callbackUntil: null,
  urgency: null,
  urgent: false,
  serviceId: null,
  fitIssue: null,
  flags: [],
  openQuestions: [],
  safetyFlag: false,
  aiTurns: 0,
}

const aiTurn: IntakeTurn = {
  reply: 'Merci! Quelle est votre adresse?',
  callerName: 'Marie',
  address: null,
  city: null,
  jobDescription: 'fuite',
  callbackFrom: null,
  callbackUntil: null,
  callbackNote: null,
  urgency: null,
  serviceRef: null,
  serviceMatch: 'unclear',
  questions: [],
  flag: null,
  complete: false,
}

const heater: ProfileService = {
  id: 'svc_heater',
  name: 'Chauffe-eau',
  offered: true,
  priceMin: 150,
  priceMax: 250,
  priceUnit: 'job',
  note: null,
}

const base: TurnInput = {
  businessName: business.businessName,
  profile: { serviceCities: [], services: [heater] },
  current: empty,
  turn: aiTurn,
  danger: false,
  textedIn: false,
  timezone: 'America/Toronto',
  localNow: '2026-12-29T14:05',
  alreadySent: [],
}

describe('planTurn', () => {
  it('sends the AI reply and saves the fields', () => {
    const out = planTurn(base)
    expect(out.body).toBe(aiTurn.reply)
    expect(out.closing).toBe(false)
    expect(out.fields).toMatchObject({
      callerName: 'Marie',
      jobDescription: 'fuite',
      aiTurns: 1,
    })
  })

  it('starts with the 911 warning and flags the lead when danger was mentioned, even if the AI says not urgent', () => {
    const out = planTurn({
      ...base,
      danger: true,
      turn: { ...aiTurn, urgency: 'flexible' },
    })
    expect(out.body.startsWith(smsFr.emergencyPrefix)).toBe(true)
    expect(out.fields.urgent).toBe(true)
    expect(out.fields.urgency).toBe('emergency')
    expect(out.fields.safetyFlag).toBe(true)
  })

  it('still warns about 911 when the AI fails', () => {
    const out = planTurn({ ...base, turn: null, danger: true })
    expect(out.body).toBe(
      `${smsFr.emergencyPrefix}\n${smsFr.aiFallback(business)}`,
    )
    expect(out.closing).toBe(false)
  })

  it('never clears a field the AI returns as null', () => {
    const out = planTurn({
      ...base,
      current: {
        ...empty,
        address: 'Laval',
        urgency: 'today',
        urgent: true,
        safetyFlag: true,
        serviceId: 'svc_heater',
      },
      turn: { ...aiTurn, address: null, urgency: null, serviceRef: null },
    })
    expect(out.fields.address).toBe('Laval')
    expect(out.fields.urgency).toBe('today')
    expect(out.fields.urgent).toBe(true)
    expect(out.fields.safetyFlag).toBe(true)
    expect(out.fields.serviceId).toBe('svc_heater')
  })

  it('makes the lead urgent for today and emergency only', () => {
    for (const [urgency, urgent] of [
      ['emergency', true],
      ['today', true],
      ['this_week', false],
      ['flexible', false],
    ] as const) {
      const out = planTurn({ ...base, turn: { ...aiTurn, urgency } })
      expect(out.fields.urgent, urgency).toBe(urgent)
    }
  })

  it('links the service from its ref', () => {
    const out = planTurn({
      ...base,
      turn: { ...aiTurn, serviceRef: 's1', serviceMatch: 'offered' },
    })
    expect(out.fields.serviceId).toBe('svc_heater')
  })

  it('sends the fixed closing message when the AI says complete', () => {
    const out = planTurn({ ...base, turn: { ...aiTurn, complete: true } })
    expect(out.closing).toBe(true)
    expect(out.body).toBe(smsFr.closing(business))
  })

  it(`closes after ${MAX_AI_TURNS} turns`, () => {
    const out = planTurn({
      ...base,
      current: { ...empty, aiTurns: MAX_AI_TURNS - 1 },
    })
    expect(out.closing).toBe(true)
    expect(out.body).toBe(smsFr.closing(business))
  })

  it('sends the fallback (and stays open) when the AI fails', () => {
    const out = planTurn({ ...base, turn: null })
    expect(out.body).toBe(smsFr.aiFallback(business))
    expect(out.closing).toBe(false)
  })

  it('adds the automated-assistant notice for a caller who texted first', () => {
    const out = planTurn({ ...base, textedIn: true })
    expect(out.body).toBe(`${smsFr.aiNotice(business)}\n${aiTurn.reply}`)
  })

  describe('questions', () => {
    it('keeps the ones it could not answer, once each', () => {
      const out = planTurn({
        ...base,
        current: { ...empty, openQuestions: ['Est-ce le joint?'] },
        turn: {
          ...aiTurn,
          questions: [
            { text: 'Est-ce le joint?', answer: 'cannot_answer' },
            { text: 'Faites-vous Laval?', answer: 'answered' },
            { text: ' Pouvez-vous venir ce soir? ', answer: 'cannot_answer' },
          ],
        },
      })
      expect(out.fields.openQuestions).toEqual([
        'Est-ce le joint?',
        'Pouvez-vous venir ce soir?',
      ])
    })

    it('keeps at most ten', () => {
      const questions = Array.from({ length: 12 }, (_, i) => ({
        text: `Question ${i}?`,
        answer: 'cannot_answer' as const,
      }))
      const out = planTurn({ ...base, turn: { ...aiTurn, questions } })
      expect(out.fields.openQuestions).toHaveLength(10)
    })
  })

  describe('flags', () => {
    it('adds a flag once and keeps the earlier ones', () => {
      const out = planTurn({
        ...base,
        current: { ...empty, flags: ['off_topic'] },
        turn: { ...aiTurn, flag: 'abusive' },
      })
      expect(out.fields.flags).toEqual(['off_topic', 'abusive'])
      const again = planTurn({
        ...base,
        current: out.fields,
        turn: { ...aiTurn, flag: 'abusive' },
      })
      expect(again.fields.flags).toEqual(['off_topic', 'abusive'])
    })

    it('a turn without a flag keeps the lead as it was', () => {
      const out = planTurn({
        ...base,
        current: { ...empty, flags: ['off_topic'] },
      })
      expect(out.fields.flags).toEqual(['off_topic'])
    })
  })

  describe('fit', () => {
    const laval = { serviceCities: ['Laval'], services: [heater] }

    it('flags a city outside his area and tells the caller once', () => {
      const turn = { ...aiTurn, address: 'Longueuil', city: 'Longueuil' }
      const out = planTurn({ ...base, profile: laval, turn })
      expect(out.fields.fitIssue).toBe('outside_area')
      expect(out.body).toBe(`${smsFr.fitNotice(business)}\n${aiTurn.reply}`)
      // Already said: only the reply.
      const again = planTurn({
        ...base,
        profile: laval,
        turn,
        current: { ...empty, fitIssue: 'outside_area' },
      })
      expect(again.body).toBe(aiTurn.reply)
    })

    it('flags a service he does not offer, and keeps collecting', () => {
      const out = planTurn({
        ...base,
        turn: { ...aiTurn, serviceMatch: 'not_offered' },
      })
      expect(out.fields.fitIssue).toBe('service_not_offered')
      expect(out.closing).toBe(false)
    })

    it('clears the flag when the caller corrects the city', () => {
      const out = planTurn({
        ...base,
        profile: laval,
        current: { ...empty, fitIssue: 'outside_area' },
        turn: { ...aiTurn, address: 'Laval', city: 'Laval' },
      })
      expect(out.fields.fitIssue).toBeNull()
    })
  })

  describe('area check', () => {
    const unknown = { ...aiTurn, address: 'Olival', city: null, complete: true }

    it('asks again instead of closing when the city does not exist', () => {
      const out = planTurn({ ...base, turn: unknown })
      expect(out.body).toBe(smsFr.unknownArea)
      expect(out.closing).toBe(false)
      expect(out.fields.address).toBeNull()
      expect(out.fields.callerName).toBe('Marie')
    })
    it('does not trust a city the AI made up', () => {
      const out = planTurn({ ...base, turn: { ...unknown, city: 'Olival' } })
      expect(out.body).toBe(smsFr.unknownArea)
    })
    it('asks only once, then keeps what the caller says', () => {
      const out = planTurn({
        ...base,
        turn: unknown,
        alreadySent: [`911\n${smsFr.unknownArea}`],
      })
      expect(out.closing).toBe(true)
      expect(out.fields.address).toBe('Olival')
    })
    it('accepts a neighbourhood of a real city', () => {
      const out = planTurn({
        ...base,
        turn: { ...unknown, address: 'Rosemont', city: 'Montréal' },
      })
      expect(out.closing).toBe(true)
      expect(out.fields.address).toBe('Rosemont')
    })
  })

  describe('callback time', () => {
    const tomorrowMorning = {
      ...aiTurn,
      callbackFrom: '2026-12-30T08:00',
      callbackUntil: '2026-12-30T12:00',
      complete: true,
    }

    it('saves a date written by code, and the instants', () => {
      const out = planTurn({ ...base, turn: tomorrowMorning })
      expect(out.closing).toBe(true)
      expect(out.fields.callbackTime).toBe(
        'mercredi 30 décembre, entre 8 h et 12 h',
      )
      expect(out.fields.callbackFrom?.toISOString()).toBe(
        '2026-12-30T13:00:00.000Z',
      )
      expect(out.fields.callbackUntil?.toISOString()).toBe(
        '2026-12-30T17:00:00.000Z',
      )
    })

    it('keeps a note when the caller gave no date', () => {
      const out = planTurn({
        ...base,
        turn: { ...aiTurn, callbackNote: "n'importe quand" },
      })
      expect(out.fields.callbackTime).toBe("n'importe quand")
      expect(out.fields.callbackFrom).toBeNull()
    })

    const past = {
      ...aiTurn,
      callbackFrom: '2026-12-29T10:00',
      callbackUntil: '2026-12-29T10:00',
      complete: true,
    }

    it('asks again when the time is already past', () => {
      const out = planTurn({ ...base, turn: past })
      expect(out.body).toBe(smsFr.impossibleTime)
      expect(out.closing).toBe(false)
      expect(out.fields.callbackTime).toBeNull()
    })
    it('accepts no limit', () => {
      const out = planTurn({
        ...base,
        turn: { ...past, callbackUntil: null },
      })
      expect(out.closing).toBe(true)
      expect(out.fields.callbackTime).toBe(
        'à partir du mardi 29 décembre, 10 h',
      )
    })
    it('never asks on the last turn', () => {
      const out = planTurn({
        ...base,
        turn: past,
        current: { ...empty, aiTurns: MAX_AI_TURNS - 1 },
      })
      expect(out.closing).toBe(true)
      expect(out.fields.callbackTime).toBe('mardi 29 décembre, à 10 h')
    })
  })
})
