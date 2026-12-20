import { describe, expect, it } from 'vitest'
import { parseLeadSearch } from './lead-search.js'

describe('parseLeadSearch', () => {
  it('matches part of the name', () => {
    expect(parseLeadSearch('Marie')).toEqual({
      namePattern: '%Marie%',
      phonePattern: null,
    })
  })

  it('escapes LIKE wildcards and backslashes', () => {
    expect(parseLeadSearch('50%_a\\b').namePattern).toBe('%50\\%\\_a\\\\b%')
  })

  it('keeps only the digits for the phone', () => {
    expect(parseLeadSearch('(514) 555-1234').phonePattern).toBe('%5145551234%')
    expect(parseLeadSearch('514 555').phonePattern).toBe('%514555%')
  })

  it('needs 3+ digits to search the phone', () => {
    expect(parseLeadSearch('51').phonePattern).toBeNull()
    expect(parseLeadSearch('Jo 5').phonePattern).toBeNull()
    expect(parseLeadSearch('555').phonePattern).toBe('%555%')
  })
})
