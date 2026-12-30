import { describe, expect, it } from 'vitest'
import { formatPhone, isTextableNumber, toCanadianE164 } from './phone.js'

describe('toCanadianE164', () => {
  it.each([
    ['514 555-1234', '+15145551234'],
    ['(438) 555-1234', '+14385551234'],
    ['+1 819-555-1234', '+18195551234'],
    ['15145551234', '+15145551234'],
  ])('%s → %s', (input, expected) => {
    expect(toCanadianE164(input)).toBe(expected)
  })

  it.each(['212 555-1234', '555-1234', '+33 1 23 45 67 89', ''])(
    'rejects %s',
    (input) => {
      expect(toCanadianE164(input)).toBeNull()
    },
  )
})

describe('isTextableNumber', () => {
  it('accepts North American numbers only', () => {
    expect(isTextableNumber('+15145551234')).toBe(true)
    expect(isTextableNumber('anonymous')).toBe(false)
    expect(isTextableNumber('+266696687')).toBe(false)
  })
})

describe('formatPhone', () => {
  it('formats North American numbers', () => {
    expect(formatPhone('+15145551234')).toBe('(514) 555-1234')
    expect(formatPhone('anonymous')).toBe('anonymous')
  })
})
