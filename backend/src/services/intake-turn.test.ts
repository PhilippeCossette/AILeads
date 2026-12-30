import { describe, expect, it } from 'vitest'
import { smsFr } from '../lib/i18n/sms.fr.js'
import type { IntakeTurn } from './intake-ai.service.js'
import { MAX_AI_TURNS, planTurn } from './intake-turn.js'
import type { LeadFields } from './intake-turn.js'

const business = { businessName: 'Rénovations Tremblay' }

const empty: LeadFields = {
  callerName: null,
  address: null,
  jobDescription: null,
  callbackTime: null,
  urgent: false,
  safetyFlag: false,
  aiTurns: 0,
}

const aiTurn: IntakeTurn = {
  reply: 'Merci! Quelle est votre adresse?',
  callerName: 'Marie',
  address: null,
  city: null,
  jobDescription: 'fuite',
  callbackTime: null,
  callbackUntil: null,
  urgent: false,
  complete: false,
}

const base = {
  businessName: business.businessName,
  current: empty,
  turn: aiTurn,
  danger: false,
  textedIn: false,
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
    const out = planTurn({ ...base, danger: true })
    expect(out.body.startsWith(smsFr.emergencyPrefix)).toBe(true)
    expect(out.fields.urgent).toBe(true)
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
      current: { ...empty, address: 'Laval', urgent: true, safetyFlag: true },
      turn: { ...aiTurn, address: null, urgent: false },
    })
    expect(out.fields.address).toBe('Laval')
    expect(out.fields.urgent).toBe(true)
    expect(out.fields.safetyFlag).toBe(true)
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

  describe('callback time check', () => {
    const past = {
      ...aiTurn,
      callbackTime: "aujourd'hui à 10 h",
      callbackUntil: '2026-12-29T10:00',
      complete: true,
    }

    it('asks again when the time is already past', () => {
      const out = planTurn({ ...base, turn: past })
      expect(out.body).toBe(smsFr.impossibleTime)
      expect(out.closing).toBe(false)
      expect(out.fields.callbackTime).toBeNull()
    })
    it('accepts a coming time, or no limit', () => {
      for (const callbackUntil of ['2026-12-30T12:00', null]) {
        const out = planTurn({ ...base, turn: { ...past, callbackUntil } })
        expect(out.closing).toBe(true)
      }
    })
    it('never asks on the last turn', () => {
      const out = planTurn({
        ...base,
        turn: past,
        current: { ...empty, aiTurns: MAX_AI_TURNS - 1 },
      })
      expect(out.closing).toBe(true)
      expect(out.fields.callbackTime).toBe(past.callbackTime)
    })
  })
})
