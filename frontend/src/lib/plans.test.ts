import { describe, expect, it } from 'vitest'
import { planLeadLimit, winRate } from './plans'

describe('plans', () => {
  it('gives the monthly lead limit per plan', () => {
    expect(planLeadLimit('base')).toBe(100)
    expect(planLeadLimit('pro')).toBe(300)
    expect(planLeadLimit(null)).toBeNull()
  })

  it('computes the win rate from handled leads only', () => {
    expect(winRate(0, 0)).toBeNull()
    expect(winRate(1, 2)).toBe(33)
    expect(winRate(3, 0)).toBe(100)
  })
})
