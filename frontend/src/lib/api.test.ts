import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  API_URL,
  ApiError,
  callToRecordGreeting,
  completeOnboarding,
  createLead,
  createOrganization,
  deleteLead,
  draftLead,
  getLeadSummary,
  getMe,
  getOrganization,
  isUnauthorized,
  leadVoicemailUrl,
  listLeads,
  previewAssistant,
  suggestBusinessProfile,
  putFaqs,
  putServices,
  requestAlertPhoneCode,
  searchCities,
  updateLead,
  updateOrganization,
  updateVoicemailGreeting,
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

  it('completeOnboarding: POST without a body', async () => {
    const fetchMock = mockFetch(Response.json(org))
    await completeOnboarding()
    const [input, init] = fetchMock.mock.calls[0] ?? []
    expect(String(input)).toBe(`${API_URL}/organization/onboarding/complete`)
    expect(init?.method).toBe('POST')
    expect(init?.body).toBeUndefined()
  })

  it('requestAlertPhoneCode: handles 204 No Content', async () => {
    const fetchMock = mockFetch(new Response(null, { status: 204 }))
    await expect(
      requestAlertPhoneCode({ phone: '514 555-1234' }),
    ).resolves.toBeUndefined()
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      `${API_URL}/phone-number/alert-phone`,
    )
  })

  it('updateVoicemailGreeting: PUT JSON body', async () => {
    const fetchMock = mockFetch(Response.json({}))
    await updateVoicemailGreeting({ greeting: null })
    const init = fetchMock.mock.calls[0]?.[1]
    expect(init?.method).toBe('PUT')
    expect(init?.body).toBe(JSON.stringify({ greeting: null }))
  })

  it('callToRecordGreeting: POST without a body', async () => {
    const fetchMock = mockFetch(new Response(null, { status: 204 }))
    await expect(callToRecordGreeting()).resolves.toBeUndefined()
    const [input, init] = fetchMock.mock.calls[0] ?? []
    expect(String(input)).toBe(`${API_URL}/phone-number/greeting-recording`)
    expect(init?.method).toBe('POST')
    expect(init?.body).toBeUndefined()
  })

  it('leadVoicemailUrl: encodes the id', () => {
    expect(leadVoicemailUrl('a/b')).toBe(`${API_URL}/leads/a%2Fb/voicemail`)
  })

  it('listLeads: no query string without filters', async () => {
    const fetchMock = mockFetch(Response.json({ leads: [], nextCursor: null }))
    await listLeads({})
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(`${API_URL}/leads`)
  })

  it('listLeads: sends only the filters that are set, encoded', async () => {
    const fetchMock = mockFetch(Response.json({ leads: [], nextCursor: null }))
    await listLeads({ status: 'won', q: 'Marie & fils', cursor: undefined })
    const url = new URL(String(fetchMock.mock.calls[0]?.[0]))
    expect(url.pathname).toBe('/api/leads')
    expect([...url.searchParams]).toEqual([
      ['status', 'won'],
      ['q', 'Marie & fils'],
    ])
  })

  it('getLeadSummary: GET /api/leads/summary', async () => {
    const fetchMock = mockFetch(Response.json({}))
    await getLeadSummary()
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      `${API_URL}/leads/summary`,
    )
  })

  it('updateLead: PATCH JSON body to the encoded id', async () => {
    const fetchMock = mockFetch(Response.json({}))
    await updateLead('a/b', { status: 'contacted' })
    const [input, init] = fetchMock.mock.calls[0] ?? []
    expect(String(input)).toBe(`${API_URL}/leads/a%2Fb`)
    expect(init?.method).toBe('PATCH')
    expect(init?.body).toBe(JSON.stringify({ status: 'contacted' }))
  })

  it('createLead and draftLead: POST JSON body', async () => {
    const fetchMock = mockFetch(Response.json({}))
    const input = {
      callerPhone: '514 555-1234',
      callerName: null,
      address: null,
      jobDescription: null,
      callbackFrom: '2027-01-04T08:00',
      callbackUntil: '2027-01-04T12:00',
      callbackTime: null,
      urgency: 'this_week' as const,
      serviceId: null,
    }
    await createLead(input)
    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(String(url)).toBe(`${API_URL}/leads`)
    expect(init?.method).toBe('POST')
    expect(init?.body).toBe(JSON.stringify(input))

    const draftMock = mockFetch(Response.json({}))
    await draftLead({ text: 'Marie à Laval' })
    const [draftUrl, draftInit] = draftMock.mock.calls[0] ?? []
    expect(String(draftUrl)).toBe(`${API_URL}/leads/draft`)
    expect(draftInit?.method).toBe('POST')
    expect(draftInit?.body).toBe(JSON.stringify({ text: 'Marie à Laval' }))
  })

  it('putServices and putFaqs: PUT the whole list', async () => {
    const fetchMock = mockFetch(Response.json({ services: [] }))
    await putServices({ services: [] })
    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(String(url)).toBe(`${API_URL}/business/services`)
    expect(init?.method).toBe('PUT')
    expect(init?.body).toBe(JSON.stringify({ services: [] }))

    const faqMock = mockFetch(Response.json({ faqs: [] }))
    await putFaqs({ faqs: [] })
    expect(String(faqMock.mock.calls[0]?.[0])).toBe(`${API_URL}/business/faqs`)
  })

  it('previewAssistant: POSTs the conversation', async () => {
    const fetchMock = mockFetch(Response.json({ reply: 'Merci!' }))
    const messages = [{ direction: 'inbound' as const, body: 'Allo' }]
    await previewAssistant({ messages })
    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(String(url)).toBe(`${API_URL}/assistant/preview`)
    expect(init?.method).toBe('POST')
    expect(init?.body).toBe(JSON.stringify({ messages }))
  })

  it('suggestBusinessProfile: POSTs the website', async () => {
    const fetchMock = mockFetch(Response.json({ sources: [] }))
    await suggestBusinessProfile({ website: 'https://plomberie.ca/' })
    const [url, init] = fetchMock.mock.calls[0] ?? []
    expect(String(url)).toBe(`${API_URL}/business/suggest`)
    expect(init?.method).toBe('POST')
    expect(init?.body).toBe(
      JSON.stringify({ website: 'https://plomberie.ca/' }),
    )
  })

  it('searchCities: encodes the query', async () => {
    const fetchMock = mockFetch(Response.json({ cities: [] }))
    await searchCities('Saint-Jé & co')
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe(
      `${API_URL}/places/cities?q=Saint-J%C3%A9%20%26%20co`,
    )
  })

  it('deleteLead: DELETE, handles 204 No Content', async () => {
    const fetchMock = mockFetch(new Response(null, { status: 204 }))
    await expect(deleteLead('lead_1')).resolves.toBeUndefined()
    const [input, init] = fetchMock.mock.calls[0] ?? []
    expect(String(input)).toBe(`${API_URL}/leads/lead_1`)
    expect(init?.method).toBe('DELETE')
    expect(init?.body).toBeUndefined()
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
