import { describe, expect, it } from 'vitest'
import { formatRelativeTime } from './date'

const now = new Date('2026-12-20T15:00:00Z')
const ago = (ms: number) => new Date(now.getTime() - ms)
const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

describe('formatRelativeTime', () => {
  it('just now under a minute (and for clocks slightly ahead)', () => {
    expect(formatRelativeTime(ago(30_000), now)).toBe('à l’instant')
    expect(formatRelativeTime(ago(-5_000), now)).toBe('à l’instant')
  })

  it('minutes, then hours', () => {
    expect(formatRelativeTime(ago(5 * MINUTE), now)).toBe('il y a 5 minutes')
    expect(formatRelativeTime(ago(3 * HOUR + 10 * MINUTE), now)).toBe(
      'il y a 3 heures',
    )
  })

  it('days for the last week', () => {
    expect(formatRelativeTime(ago(DAY + HOUR), now)).toBe('hier')
    expect(formatRelativeTime(ago(4 * DAY), now)).toBe('il y a 4 jours')
  })

  it('the date after a week, with the year only when it differs', () => {
    expect(formatRelativeTime(new Date('2026-12-02T15:00:00Z'), now)).toBe(
      '2 déc.',
    )
    expect(formatRelativeTime(new Date('2025-11-12T15:00:00Z'), now)).toBe(
      '12 nov. 2025',
    )
  })
})
