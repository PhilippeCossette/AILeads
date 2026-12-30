import { describe, expect, it } from 'vitest'
import { safeRedirectPath } from './redirect'

describe('safeRedirectPath', () => {
  it('keeps app paths', () => {
    expect(safeRedirectPath('/leads/abc')).toBe('/leads/abc')
    expect(safeRedirectPath('/phone?x=1')).toBe('/phone?x=1')
  })

  it.each([
    'https://evil.com',
    '//evil.com',
    '/\\evil.com',
    'leads/abc',
    '',
    42,
    undefined,
  ])('rejects %s', (value) => {
    expect(safeRedirectPath(value)).toBeUndefined()
  })
})
