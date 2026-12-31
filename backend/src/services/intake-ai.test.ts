import { afterEach, describe, expect, it, vi } from 'vitest'

const parse = vi.fn()
vi.mock('@anthropic-ai/sdk', () => ({
  default: class {
    messages = { parse }
  },
}))

const { MAX_REPLY_LENGTH, runIntakeTurn, toClaudeMessages, truncateReply } =
  await import('./intake-ai.service.js')

const ctx = {
  businessName: 'Rénovations Tremblay',
  localNow: '2026-12-29T14:05',
  businessHours: 'lun 08:00–17:00',
  firstMessage: 'Bonjour, ici l’assistant automatisé…',
  profile: {
    trade: 'Plombier',
    description: null,
    serviceCities: [],
    acceptsEmergencies: true,
    services: [],
    faqs: [],
  },
  known: {
    callerName: null,
    address: null,
    jobDescription: null,
    callbackTime: null,
    urgency: null,
  },
}

const turn = {
  reply: 'Merci! Quelle est votre adresse?',
  callerName: 'Marie',
  address: null,
  city: null,
  jobDescription: 'fuite',
  callbackFrom: null,
  callbackUntil: null,
  callbackNote: null,
  urgency: 'today',
  serviceRef: null,
  serviceMatch: 'unclear',
  complete: false,
}

const history = [
  { direction: 'outbound' as const, body: 'Bonjour…' },
  { direction: 'inbound' as const, body: "Marie, j'ai une fuite" },
]

describe('toClaudeMessages', () => {
  it('starts at the first caller message and maps roles', () => {
    expect(
      toClaudeMessages([
        ...history,
        { direction: 'outbound', body: 'Votre adresse?' },
        { direction: 'inbound', body: 'Laval' },
      ]),
    ).toEqual([
      { role: 'user', content: "Marie, j'ai une fuite" },
      { role: 'assistant', content: 'Votre adresse?' },
      { role: 'user', content: 'Laval' },
    ])
  })

  it('is empty when the caller has not written', () => {
    expect(
      toClaudeMessages([{ direction: 'outbound', body: 'Bonjour' }]),
    ).toEqual([])
  })
})

describe('truncateReply', () => {
  it('keeps short replies and cuts long ones', () => {
    expect(truncateReply('  Bonjour  ')).toBe('Bonjour')
    const cut = truncateReply('a'.repeat(1000))
    expect(cut.length).toBe(MAX_REPLY_LENGTH)
    expect(cut.endsWith('…')).toBe(true)
  })
})

describe('runIntakeTurn', () => {
  afterEach(() => {
    parse.mockReset()
  })

  it('returns the parsed turn', async () => {
    parse.mockResolvedValue({ stop_reason: 'end_turn', parsed_output: turn })
    await expect(runIntakeTurn(ctx, history)).resolves.toEqual(turn)
    const params = parse.mock.calls[0]?.[0]
    expect(params.model).toBe('test-model')
    expect(params.messages).toEqual([
      { role: 'user', content: "Marie, j'ai une fuite" },
    ])
    expect(params.output_config.effort).toBe('medium')
    // The rules are cached; the business's profile is in the second block.
    expect(params.system[0].cache_control).toEqual({ type: 'ephemeral' })
    expect(params.system[1].text).toContain('Trade: Plombier')
    expect(params.system[1].text).toContain('Emergencies: handled')
  })

  it('returns null on a refusal', async () => {
    parse.mockResolvedValue({
      stop_reason: 'refusal',
      stop_details: null,
      parsed_output: null,
    })
    await expect(runIntakeTurn(ctx, history)).resolves.toBeNull()
  })

  it('returns null when the output could not be parsed', async () => {
    parse.mockResolvedValue({ stop_reason: 'max_tokens', parsed_output: null })
    await expect(runIntakeTurn(ctx, history)).resolves.toBeNull()
  })

  it('returns null on an API error', async () => {
    parse.mockRejectedValue(new Error('overloaded'))
    await expect(runIntakeTurn(ctx, history)).resolves.toBeNull()
  })

  it('does not call the API when the caller has not written', async () => {
    await expect(runIntakeTurn(ctx, [history[0]!])).resolves.toBeNull()
    expect(parse).not.toHaveBeenCalled()
  })
})
