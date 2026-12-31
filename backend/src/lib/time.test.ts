import { describe, expect, it } from 'vitest'
import {
  HH_MM,
  calendar,
  callbackLabel,
  isComingMoment,
  isLocalDateTime,
  localDateTime,
  localToInstant,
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

describe('isLocalDateTime', () => {
  it('accepts real local moments only', () => {
    expect(isLocalDateTime('2027-01-01T17:00')).toBe(true)
    expect(isLocalDateTime('2027-02-31T10:00')).toBe(false)
    expect(isLocalDateTime('2027-01-01 17:00')).toBe(false)
  })
})

describe('localToInstant', () => {
  it('uses the offset of that day, winter and summer', () => {
    expect(
      localToInstant('2027-01-15T09:00', 'America/Toronto').toISOString(),
    ).toBe('2027-01-15T14:00:00.000Z')
    expect(
      localToInstant('2027-07-15T09:00', 'America/Toronto').toISOString(),
    ).toBe('2027-07-15T13:00:00.000Z')
  })

  it('handles the DST change days', () => {
    // 14 March 2027: 02:00 → 03:00. 7 November 2027: 02:00 → 01:00.
    expect(
      localToInstant('2027-03-14T12:00', 'America/Toronto').toISOString(),
    ).toBe('2027-03-14T16:00:00.000Z')
    expect(
      localToInstant('2027-11-07T12:00', 'America/Toronto').toISOString(),
    ).toBe('2027-11-07T17:00:00.000Z')
  })

  it('depends on the time zone', () => {
    expect(
      localToInstant('2027-01-15T09:00', 'America/Halifax').toISOString(),
    ).toBe('2027-01-15T13:00:00.000Z')
    expect(
      localToInstant('2027-01-15T09:00', 'America/Vancouver').toISOString(),
    ).toBe('2027-01-15T17:00:00.000Z')
  })

  it('round-trips with localDateTime', () => {
    const local = '2027-06-02T18:30'
    expect(
      localDateTime(
        'America/Winnipeg',
        localToInstant(local, 'America/Winnipeg'),
      ),
    ).toBe(local)
  })
})

describe('callbackLabel', () => {
  const now = '2026-12-31T10:00'

  it('writes a date, never « demain »', () => {
    expect(callbackLabel('2027-01-01T08:00', '2027-01-01T12:00', now)).toBe(
      'vendredi 1er janvier 2027, entre 8 h et 12 h',
    )
    expect(callbackLabel('2026-12-31T17:00', '2026-12-31T23:59', now)).toBe(
      'jeudi 31 décembre, après 17 h',
    )
  })

  it('handles before, exact, whole day and half hours', () => {
    expect(callbackLabel(null, '2026-12-31T16:30', now)).toBe(
      "d'ici le jeudi 31 décembre, 16 h 30",
    )
    expect(callbackLabel('2026-12-31T00:00', '2026-12-31T16:00', now)).toBe(
      'jeudi 31 décembre, avant 16 h',
    )
    expect(callbackLabel('2026-12-31T14:00', '2026-12-31T14:00', now)).toBe(
      'jeudi 31 décembre, à 14 h',
    )
    expect(callbackLabel('2026-12-31T00:00', '2026-12-31T23:59', now)).toBe(
      'jeudi 31 décembre',
    )
  })

  it('handles open ends and several days', () => {
    expect(callbackLabel('2027-01-04T09:00', null, now)).toBe(
      'à partir du lundi 4 janvier 2027, 9 h',
    )
    expect(callbackLabel('2027-01-04T00:00', '2027-01-05T23:59', now)).toBe(
      'du lundi 4 janvier 2027 au mardi 5 janvier 2027',
    )
    expect(callbackLabel(null, null, now)).toBeNull()
  })
})
