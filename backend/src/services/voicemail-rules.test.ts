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
  urgent: false,
  safetyFlag: false,
}
const full: CallAnalysis = {
  callerName: 'Marie',
  address: 'Laval',
  jobDescription: 'fuite',
  callbackTime: 'demain matin',
  urgent: false,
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
