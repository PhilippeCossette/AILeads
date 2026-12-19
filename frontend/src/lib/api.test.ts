import { afterEach, describe, expect, it, vi } from 'vitest'
import { API_URL, ApiError, getMe } from './api'

function mockFetch(response: Response) {
  const fetchMock = vi.fn<typeof fetch>(() => Promise.resolve(response))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('api', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('getMe calls /api/me with cookies', async () => {
    const me = { id: 'u1', email: 'jean@example.com', name: 'Jean' }
    const fetchMock = mockFetch(Response.json(me))

    await expect(getMe()).resolves.toEqual(me)
    const [input, init] = fetchMock.mock.calls[0] ?? []
    expect(String(input)).toBe(`${API_URL}/me`)
    expect(API_URL.endsWith('/api')).toBe(true)
    expect(init?.credentials).toBe('include')
  })

  it('throws ApiError with the backend status and message', async () => {
    mockFetch(Response.json({ error: 'Unauthorized' }, { status: 401 }))

    const err = await getMe().catch((e: unknown) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(err).toMatchObject({ status: 401, message: 'Unauthorized' })
  })
})
