import { describe, expect, it } from 'vitest'
import { draftFromText, missingDetails, parseAddLeadSearch } from './add-lead'

describe('add lead', () => {
  it('reads the mode from the URL and ignores anything else', () => {
    expect(parseAddLeadSearch({ add: 'voice' })).toEqual({ add: 'voice' })
    expect(parseAddLeadSearch({ add: 'manual', q: 'x' })).toEqual({
      add: 'manual',
    })
    expect(parseAddLeadSearch({ add: 'other' })).toEqual({})
    expect(parseAddLeadSearch({})).toEqual({})
  })

  it('keeps his words as the job when the AI could not read them', () => {
    const draft = draftFromText('  fuite chez Marie ')
    expect(draft.jobDescription).toBe('fuite chez Marie')
    expect(draft.callerPhone).toBeNull()
  })

  it('lists what he did not say', () => {
    const draft = draftFromText('fuite')
    expect(missingDetails(draft)).toEqual(['phone', 'name', 'area', 'callback'])
    expect(
      missingDetails({
        ...draft,
        callerPhone: '+15145551234',
        callerName: 'Marie',
        address: 'Laval',
        callbackFrom: '2026-12-31T08:00',
      }),
    ).toEqual([])
  })
})
