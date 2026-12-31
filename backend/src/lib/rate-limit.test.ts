import { expect, it } from 'vitest'
import { createRateLimit } from './rate-limit.js'

it('allows max hits per key, then again once the window has passed', () => {
  const allow = createRateLimit({ max: 2, windowMs: 1000 })
  expect(allow('a', 0)).toBe(true)
  expect(allow('a', 500)).toBe(true)
  expect(allow('a', 900)).toBe(false)
  expect(allow('b', 900)).toBe(true)
  expect(allow('a', 1000)).toBe(true)
  expect(allow('a', 1001)).toBe(false)
})
