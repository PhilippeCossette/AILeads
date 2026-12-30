import { describe, expect, it } from 'vitest'
import { HH_MM, toHHMM, toMinutes } from './time.js'

describe('time helpers', () => {
  it('validates HH:MM', () => {
    expect(HH_MM.test('08:00')).toBe(true)
    expect(HH_MM.test('23:59')).toBe(true)
    expect(HH_MM.test('24:00')).toBe(false)
    expect(HH_MM.test('8:00')).toBe(false)
    expect(HH_MM.test('08:60')).toBe(false)
  })

  it('converts to minutes and from Postgres time', () => {
    expect(toMinutes('08:30')).toBe(510)
    expect(toHHMM('17:45:00')).toBe('17:45')
  })
})
