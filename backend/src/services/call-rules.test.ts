import { describe, expect, it } from 'vitest'
import { isCallEnded } from './call-rules.js'

describe('isCallEnded', () => {
  it('knows the final statuses', () => {
    expect(isCallEnded('completed')).toBe(true)
    expect(isCallEnded('no-answer')).toBe(true)
    expect(isCallEnded('in-progress')).toBe(false)
  })
})
