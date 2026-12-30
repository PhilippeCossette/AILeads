import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const parse = vi.fn()
vi.mock('@anthropic-ai/sdk', () => ({
  default: class {
    messages = { parse }
  },
}))
vi.mock('../db/index.js', async () => ({
  db: await (await import('../test/db.js')).createTestDb(),
}))
const { db } = await import('../db/index.js')
const { organization } = await import('../db/schema.js')
const { draftLeadForOrg, extractLead } = await import('./lead-draft.service.js')

const NOW = '2026-12-29T14:05'
const output = {
  callerPhone: '514 555 1234',
  callerName: ' Marie ',
  address: 'Laval',
  city: 'Laval',
  jobDescription: '',
  callbackTime: null,
  callbackUntil: null,
  urgent: false,
  newCustomer: false,
}
const answer = (
  changes: Partial<Record<keyof typeof output, string | boolean | null>> = {},
) =>
  parse.mockResolvedValue({
    stop_reason: 'end_turn',
    parsed_output: { ...output, ...changes },
  })
const sentText = (): string => parse.mock.lastCall?.[0].messages[0].content

describe('extractLead', () => {
  beforeEach(() => {
    parse.mockReset()
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
  })
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('cleans the details and the phone number', async () => {
    answer()
    expect(await extractLead('Marie', NOW)).toEqual({
      callerPhone: '+15145551234',
      callerName: 'Marie',
      address: 'Laval',
      jobDescription: null,
      callbackTime: null,
      urgent: false,
      toCheck: [],
      newCustomer: false,
    })
  })
  it('drops a phone number with a missing digit', async () => {
    answer({ callerPhone: '514 555 123' })
    expect(await extractLead('x', NOW)).toMatchObject({ callerPhone: null })
  })
  it('keeps an unknown city and a past time, to check', async () => {
    answer({
      address: 'Olival',
      city: null,
      callbackTime: 'ce matin',
      callbackUntil: '2026-12-29T10:00',
    })
    expect(await extractLead('x', NOW)).toMatchObject({
      address: 'Olival',
      callbackTime: 'ce matin',
      toCheck: ['address', 'callbackTime'],
    })
  })
  it('gives the earlier text as context', async () => {
    answer({ newCustomer: true })
    const result = await extractLead('Paul', NOW, {
      text: 'Marie',
      savedAsLead: true,
    })
    expect(result?.newCustomer).toBe(true)
    expect(sentText()).toContain('<earlier>\nMarie\n</earlier>')
    expect(sentText()).toContain('already saved')
  })
  it('is never a new customer without an earlier text', async () => {
    answer({ newCustomer: true })
    expect((await extractLead('x', NOW))?.newCustomer).toBe(false)
  })
  it('is null on a refusal or an API error', async () => {
    parse.mockResolvedValue({ stop_reason: 'refusal', parsed_output: null })
    expect(await extractLead('x', NOW)).toBeNull()
    parse.mockRejectedValue(new Error('down'))
    expect(await extractLead('x', NOW)).toBeNull()
  })

  it('draft: 502 if the AI fails, 429 after 20 per organization', async () => {
    await db.insert(organization).values({ id: 'o', name: 'X' })
    parse.mockRejectedValueOnce(new Error('down'))
    await expect(draftLeadForOrg('o', 'x')).rejects.toMatchObject({
      status: 502,
    })
    answer()
    for (let i = 0; i < 19; i++) {
      expect(await draftLeadForOrg('o', 'x')).not.toHaveProperty('newCustomer')
    }
    await expect(draftLeadForOrg('o', 'x')).rejects.toMatchObject({
      status: 429,
    })
  })
})
