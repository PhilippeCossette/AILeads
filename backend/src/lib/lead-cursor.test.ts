import { describe, expect, it } from 'vitest'
import { decodeLeadCursor, encodeLeadCursor } from './lead-cursor.js'

const cursor = {
  createdAt: '2026-12-20T14:03:07.123456Z',
  id: '6f1c1f0e-8d8a-4f3e-9f0a-2b1c3d4e5f60',
}

const encode = (text: string) => Buffer.from(text).toString('base64url')

describe('lead cursor', () => {
  it('round-trips', () => {
    expect(decodeLeadCursor(encodeLeadCursor(cursor))).toEqual(cursor)
  })

  it('is URL-safe', () => {
    expect(encodeLeadCursor(cursor)).toMatch(/^[A-Za-z0-9_-]+$/)
  })

  it('rejects garbage', () => {
    expect(decodeLeadCursor('not a cursor')).toBeNull()
    expect(decodeLeadCursor('')).toBeNull()
  })

  it('rejects the wrong shape', () => {
    expect(decodeLeadCursor(encode(cursor.createdAt))).toBeNull()
    expect(
      decodeLeadCursor(encode(`${cursor.createdAt}|${cursor.id}|x`)),
    ).toBeNull()
    expect(
      decodeLeadCursor(encode(`${cursor.createdAt}|not-a-uuid`)),
    ).toBeNull()
  })

  it('rejects a bad or truncated timestamp', () => {
    expect(decodeLeadCursor(encode(`2026-12-20|${cursor.id}`))).toBeNull()
    expect(
      decodeLeadCursor(encode(`2026-12-20T14:03:07.123Z|${cursor.id}`)),
    ).toBeNull()
    expect(
      decodeLeadCursor(encode(`2026-13-45T99:03:07.123456Z|${cursor.id}`)),
    ).toBeNull()
  })

  it('rejects SQL in the parts', () => {
    expect(
      decodeLeadCursor(
        encode(`${cursor.createdAt}'; drop table lead;--|${cursor.id}`),
      ),
    ).toBeNull()
  })
})
