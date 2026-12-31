import { describe, expect, it } from 'vitest'
import type { CallAnalysis } from './call-analysis.service.js'
import {
  mergeAnalysis,
  missingDetails,
  transcribedText,
  voicemailReply,
} from './voicemail-rules.js'
import type { CallFields } from './voicemail-rules.js'

const empty: CallFields = {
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
  safetyFlag: false,
}
const full: CallAnalysis = {
  callerName: 'Marie',
  address: 'Laval',
  jobDescription: 'fuite',
  callbackTime: 'mercredi 30 décembre, entre 8 h et 12 h',
  callbackFrom: new Date('2026-12-30T13:00:00Z'),
  callbackUntil: new Date('2026-12-30T17:00:00Z'),
  urgency: 'this_week',
  serviceId: 'svc_1',
  fitIssue: 'service_not_offered',
}
const businessName = 'Rénovations Tremblay'

describe('transcribedText', () => {
  it('reads what was said', () => {
    expect(transcribedText('{"transcript":" allô ","confidence":0.9}')).toBe(
      'allô',
    )
  })
  it('is null for silence or anything unexpected', () => {
    for (const data of ['', '{"transcript":""}', '{}', 'null', 'oops']) {
      expect(transcribedText(data), data).toBeNull()
    }
  })
})

describe('mergeAnalysis', () => {
  it('fills what is empty and never replaces what is known', () => {
    const merged = mergeAnalysis({ ...empty, callerName: 'Luc' }, full, false)
    expect(merged.callerName).toBe('Luc')
    expect(merged.address).toBe('Laval')
  })
  it('takes the callback window as a whole, and the new fields', () => {
    const merged = mergeAnalysis(empty, full, false)
    expect(merged).toMatchObject({
      callbackTime: full.callbackTime,
      callbackFrom: full.callbackFrom,
      callbackUntil: full.callbackUntil,
      urgency: 'this_week',
      urgent: false,
      serviceId: 'svc_1',
      fitIssue: 'service_not_offered',
    })
    const kept = mergeAnalysis(
      { ...empty, callbackTime: "n'importe quand" },
      full,
      false,
    )
    expect(kept.callbackTime).toBe("n'importe quand")
    expect(kept.callbackFrom).toBeNull()
  })
  it('makes urgent from the level, and emergency on a danger word', () => {
    expect(
      mergeAnalysis(empty, { ...full, urgency: 'today' }, false).urgent,
    ).toBe(true)
    expect(mergeAnalysis(empty, full, true).urgency).toBe('emergency')
  })
  it('keeps the lead as it is without an analysis', () => {
    expect(mergeAnalysis(empty, null, false)).toEqual(empty)
  })
  it('a danger word flags the lead even without the AI', () => {
    const merged = mergeAnalysis(empty, null, true)
    expect(merged.urgent).toBe(true)
    expect(merged.safetyFlag).toBe(true)
  })
})

describe('voicemailReply', () => {
  const missingWith = (fields: Partial<CallFields>) =>
    missingDetails({ ...empty, ...full, ...fields })

  it('sends nothing when every detail was given', () => {
    const missing = missingWith({})
    expect(missing).toEqual([])
    expect(voicemailReply({ businessName, missing, danger: false })).toBeNull()
  })
  it('asks only for what is missing, with the notice and ARRÊT', () => {
    const text = voicemailReply({
      businessName,
      missing: missingWith({ callerName: null, address: null }),
      danger: false,
    })
    expect(text).toContain('Il nous manque votre nom et votre secteur.')
    expect(text).not.toContain('travaux')
    expect(text).toContain('assistant automatisé')
    expect(text).toContain('ARRÊT')
  })
  it('sends the standard first SMS when nothing was understood', () => {
    const text = voicemailReply({
      businessName,
      missing: missingDetails(empty),
      danger: false,
    })
    expect(text).toContain("Nous n'avons pas pu répondre")
  })
  it('sends the 911 warning first, even when nothing is missing', () => {
    expect(
      voicemailReply({ businessName, missing: [], danger: true }),
    ).toContain('911')
    expect(
      voicemailReply({ businessName, missing: ['address'], danger: true }),
    ).toMatch(/^S'il s'agit d'une urgence/)
  })
})
