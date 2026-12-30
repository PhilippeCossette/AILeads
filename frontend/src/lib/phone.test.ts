import { describe, expect, it } from 'vitest'
import { forwardingCodes, formatPhoneNumber, telHref } from './phone'

describe('formatPhoneNumber', () => {
  it('formats North American numbers', () => {
    expect(formatPhoneNumber('+15145551234')).toBe('(514) 555-1234')
  })

  it('leaves other values unchanged', () => {
    expect(formatPhoneNumber('anonymous')).toBe('anonymous')
  })
})

describe('forwardingCodes', () => {
  it('builds the GSM forwarding codes for the number', () => {
    expect(forwardingCodes('+15145551234')).toEqual({
      all: '**004*15145551234#',
      noAnswer: '**61*15145551234#',
      busy: '**67*15145551234#',
      unreachable: '**62*15145551234#',
      turnOff: '##004#',
    })
  })
})

describe('telHref', () => {
  it('builds a tel: link', () => {
    expect(telHref('+15145551234')).toBe('tel:+15145551234')
  })
})
