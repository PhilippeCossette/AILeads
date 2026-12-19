import { afterEach, describe, expect, it, vi } from 'vitest'
import { API_URL, ApiError, getHealth } from './api'

function mockFetch(response: Response) {
  const fetchMock = vi.fn<typeof fetch>(() => Promise.resolve(response))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('api', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('getHealth calls /api/health with cookies', async () => {
    const fetchMock = mockFetch(Response.json({ status: 'ok' }))

    await expect(getHealth()).resolves.toEqual({ status: 'ok' })
    const [input, init] = fetchMock.mock.calls[0] ?? []
    expect(String(input)).toBe(`${API_URL}/health`)
    expect(API_URL.endsWith('/api')).toBe(true)
    expect(init?.credentials).toBe('include')
  })

  it('throws ApiError with the backend error message', async () => {
    mockFetch(Response.json({ error: 'Not found' }, { status: 404 }))

    const err = await getHealth().catch((e: unknown) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(err).toMatchObject({ status: 404, message: 'Not found' })
  })
})
