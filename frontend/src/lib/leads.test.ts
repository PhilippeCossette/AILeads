import { describe, expect, it } from 'vitest'
import { isLeadStatus, parseDashboardSearch, searchParam } from './leads'

describe('isLeadStatus', () => {
  it('accepts only the four statuses', () => {
    expect(isLeadStatus('won')).toBe(true)
    expect(isLeadStatus('archived')).toBe(false)
    expect(isLeadStatus('toString')).toBe(false)
    expect(isLeadStatus(undefined)).toBe(false)
  })
})

describe('parseDashboardSearch', () => {
  it('keeps a valid status and a trimmed search', () => {
    expect(parseDashboardSearch({ status: 'new', q: '  Marie ' })).toEqual({
      status: 'new',
      q: 'Marie',
    })
  })

  it('drops anything invalid', () => {
    expect(parseDashboardSearch({ status: 'archived', q: '   ' })).toEqual({
      status: undefined,
      q: undefined,
    })
    expect(parseDashboardSearch({ status: 1, q: 42 })).toEqual({
      status: undefined,
      q: undefined,
    })
  })

  it('cuts a search longer than the API allows', () => {
    expect(parseDashboardSearch({ q: 'a'.repeat(150) }).q).toHaveLength(100)
  })
})

describe('searchParam', () => {
  it('sends nothing under 2 characters', () => {
    expect(searchParam(undefined)).toBeUndefined()
    expect(searchParam(' a ')).toBeUndefined()
    expect(searchParam(' ab ')).toBe('ab')
  })
})
