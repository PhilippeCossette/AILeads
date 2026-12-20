import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  API_URL,
  ApiError,
  createOrganization,
  getMe,
  getOrganization,
  isUnauthorized,
  updateOrganization,
} from './api'

function mockFetch(response: Response) {
  const fetchMock = vi.fn<typeof fetch>(() => Promise.resolve(response))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

const org = {
  id: 'org_1',
  name: 'Rénovations Tremblay',
  timezone: 'America/Toronto',
  plan: null,
  role: 'owner',
  hours: [],
}

describe('api', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('getMe: GET /api/me with cookies, no body', async () => {
    const fetchMock = mockFetch(Response.json({ id: 'u1' }))
    await getMe()
    const [input, init] = fetchMock.mock.calls[0] ?? []
    expect(String(input)).toBe(`${API_URL}/me`)
    expect(init).toMatchObject({ method: 'GET', credentials: 'include' })
    expect(init?.body).toBeUndefined()
  })

  it('getOrganization: GET /api/organization', async () => {
    const fetchMock = mockFetch(Response.json(org))
    await expect(getOrganization()).resolves.toEqual(org)
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(`${API_URL}/organization`)
  })

  it('createOrganization: POST JSON body', async () => {
    const fetchMock = mockFetch(Response.json(org, { status: 201 }))
    const input = { name: 'Rénovations Tremblay', hours: [] }
    await createOrganization(input)
    const init = fetchMock.mock.calls[0]?.[1]
    expect(init?.method).toBe('POST')
    expect(init?.headers).toEqual({ 'Content-Type': 'application/json' })
    expect(init?.body).toBe(JSON.stringify(input))
    expect(init?.credentials).toBe('include')
  })

  it('updateOrganization: PATCH JSON body', async () => {
    const fetchMock = mockFetch(Response.json(org))
    await updateOrganization({ name: 'Nouveau' })
    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe('PATCH')
  })

  it('throws ApiError with the backend status and message', async () => {
    mockFetch(Response.json({ error: 'Unauthorized' }, { status: 401 }))
    const err = await getMe().catch((e: unknown) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect(err).toMatchObject({ status: 401, message: 'Unauthorized' })
    expect(isUnauthorized(err)).toBe(true)
    expect(isUnauthorized(new ApiError(404, 'x'))).toBe(false)
  })
})
