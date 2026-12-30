import { describe, expect, it } from 'vitest'
import {
  HH_MM,
  calendar,
  isComingMoment,
  localDateTime,
  toHHMM,
  toMinutes,
} from './time.js'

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

describe('localDateTime', () => {
  it('is the time in Quebec, not UTC', () => {
    const now = new Date('2026-12-30T01:05:00Z')
    expect(localDateTime('America/Toronto', now)).toBe('2026-12-29T20:05')
  })
})

describe('calendar', () => {
  it('lists the days with their dates, across the new year', () => {
    expect(calendar('2026-12-30T23:30', 3)).toEqual([
      'mercredi 2026-12-30',
      'jeudi 2026-12-31',
      'vendredi 2027-01-01',
    ])
  })
})

describe('isComingMoment', () => {
  const now = '2026-12-29T14:05'
  it('accepts a coming moment', () => {
    expect(isComingMoment('2026-12-29T17:00', now)).toBe(true)
    expect(isComingMoment('2027-01-04T12:00', now)).toBe(true)
  })
  it('refuses the past, impossible dates and far away ones', () => {
    for (const until of [
      '2026-12-29T12:00',
      '2027-02-31T10:00',
      '2027-01-04T25:00',
      '2029-01-01T10:00',
      'demain',
    ]) {
      expect(isComingMoment(until, now), until).toBe(false)
    }
  })
})
