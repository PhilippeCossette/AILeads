import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const parse = vi.fn()
vi.mock('@anthropic-ai/sdk', () => ({
  default: class {
    messages = { parse }
  },
}))
const { suggestProfile } = await import('./business-suggest.service.js')

const WEBSITE = 'https://www.plomberie.ca/'
const fetched = (url: string, data: string) => ({
  type: 'web_fetch_tool_result',
  tool_use_id: 'srvtoolu_1',
  content: {
    type: 'web_fetch_result',
    url,
    retrieved_at: null,
    content: {
      type: 'document',
      title: null,
      citations: null,
      source: { type: 'text', media_type: 'text/plain', data },
    },
  },
})
const output = {
  trade: 'Plombier',
  description: 'Plomberie résidentielle.',
  serviceCities: ['Laval'],
  acceptsEmergencies: true,
  services: [
    {
      name: 'Réparation de fuite',
      priceMin: 150,
      priceMax: 250,
      priceUnit: 'job',
      note: null,
    },
    {
      name: 'Chauffe-eau',
      priceMin: 999,
      priceMax: 999,
      priceUnit: 'job',
      note: null,
    },
  ],
  faqs: [],
  hours: null,
}
let org = 0
// The rate limit is per organization: a new one for each test.
const nextOrg = () => `org_${org++}`

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => undefined)
})
afterEach(() => {
  vi.resetAllMocks()
  vi.restoreAllMocks()
})

describe('suggestProfile', () => {
  it('reads only his site, and keeps the prices the pages show', async () => {
    parse.mockResolvedValueOnce({
      stop_reason: 'end_turn',
      container: null,
      content: [fetched('https://www.plomberie.ca/', 'Fuite : 150 $ à 250 $')],
      parsed_output: output,
    })
    const draft = await suggestProfile(nextOrg(), { website: WEBSITE })
    expect(draft.services.map((s) => s.priceMin)).toEqual([150, null])
    expect(draft.sources).toEqual(['https://www.plomberie.ca/'])
    const [params] = parse.mock.calls[0] ?? []
    expect(params.tools).toEqual([
      expect.objectContaining({
        type: 'web_fetch_20260318',
        allowed_domains: ['plomberie.ca'],
        allowed_callers: ['direct'],
      }),
    ])
    expect(params.messages[0].content).toBe(`Website: ${WEBSITE}`)
  })

  it('continues a paused turn, in the same container', async () => {
    const paused = [fetched('https://www.plomberie.ca/', 'Accueil')]
    parse
      .mockResolvedValueOnce({
        stop_reason: 'pause_turn',
        container: { id: 'cntr_1' },
        content: paused,
        parsed_output: null,
      })
      .mockResolvedValueOnce({
        stop_reason: 'end_turn',
        container: null,
        content: [
          fetched('https://www.plomberie.ca/prix', 'Fuite 150 $ - 250 $'),
        ],
        parsed_output: output,
      })
    const draft = await suggestProfile(nextOrg(), { website: WEBSITE })
    const second = parse.mock.calls[1]?.[0]
    expect(second.container).toBe('cntr_1')
    expect(second.messages.at(-1)).toEqual({
      role: 'assistant',
      content: paused,
    })
    expect(draft.sources).toEqual([
      'https://www.plomberie.ca/',
      'https://www.plomberie.ca/prix',
    ])
  })

  it('422 when no page could be read', async () => {
    parse.mockResolvedValueOnce({
      stop_reason: 'end_turn',
      container: null,
      content: [
        {
          type: 'web_fetch_tool_result',
          tool_use_id: 'srvtoolu_1',
          content: {
            type: 'web_fetch_tool_result_error',
            error_code: 'url_not_accessible',
          },
        },
      ],
      parsed_output: { ...output, services: [] },
    })
    await expect(
      suggestProfile(nextOrg(), { website: WEBSITE }),
    ).rejects.toMatchObject({
      status: 422,
    })
  })

  it('502 when the model fails', async () => {
    parse.mockRejectedValueOnce(new Error('down'))
    await expect(
      suggestProfile(nextOrg(), { website: WEBSITE }),
    ).rejects.toMatchObject({
      status: 502,
    })
  })

  it('429 after 5 in an hour for the same organization', async () => {
    const id = nextOrg()
    parse.mockRejectedValue(new Error('down'))
    for (let i = 0; i < 5; i++) {
      await expect(
        suggestProfile(id, { website: WEBSITE }),
      ).rejects.toMatchObject({
        status: 502,
      })
    }
    await expect(
      suggestProfile(id, { website: WEBSITE }),
    ).rejects.toMatchObject({
      status: 429,
    })
  })
})
