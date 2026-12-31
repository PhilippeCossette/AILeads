import { afterEach, describe, expect, it, vi } from 'vitest'

const parse = vi.fn()
vi.mock('@anthropic-ai/sdk', () => ({
  default: class {
    messages = { parse }
  },
}))

const { runGuardedIntakeTurn, runIntakeTurn, toClaudeMessages } =
  await import('./intake-ai.service.js')
const { smsFr } = await import('../lib/i18n/sms.fr.js')

const ctx = {
  businessName: 'Rénovations Tremblay',
  localNow: '2026-12-29T14:05',
  businessHours: 'lun 08:00–17:00',
  firstMessage: 'Bonjour, ici l’assistant automatisé…',
  profile: {
    trade: 'Plombier',
    description: null,
    website: null,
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
  questions: [],
  flag: null,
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

describe('runGuardedIntakeTurn', () => {
  const rules = {
    services: [],
    allowedPhones: ['+15145550000'],
    website: null,
    callerTexts: ["Marie, j'ai une fuite"],
  }
  const answer = (reply: string) => ({
    stop_reason: 'end_turn',
    parsed_output: { ...turn, reply },
  })

  afterEach(() => {
    parse.mockReset()
  })

  it('sends a reply that passes the checks as is', async () => {
    parse.mockResolvedValueOnce(answer('Merci Marie! Dans quel secteur?'))
    const out = await runGuardedIntakeTurn(ctx, history, rules)
    expect(out?.turn.reply).toBe('Merci Marie! Dans quel secteur?')
    expect(out?.refusals).toEqual([])
    expect(parse).toHaveBeenCalledTimes(1)
  })

  it('writes a refused reply again, telling the model why', async () => {
    parse
      .mockResolvedValueOnce(answer('Il passera demain à 9 h.'))
      .mockResolvedValueOnce(
        answer('Il vous en parlera quand il vous rappellera.'),
      )
    const out = await runGuardedIntakeTurn(ctx, history, rules)
    expect(out?.turn.reply).toBe('Il vous en parlera quand il vous rappellera.')
    expect(out?.refusals).toEqual(['time_promise'])
    const retry = parse.mock.calls[1]?.[0]
    expect(retry.system[1].text).toContain('« Il passera demain à 9 h. »')
    expect(retry.system[1].text).toContain('promises a visit')
  })

  it('sends a fixed safe reply when the second one is refused too', async () => {
    parse
      .mockResolvedValueOnce(answer('Appelez le 438 555-9999.'))
      .mockResolvedValueOnce(answer('Écrivez à info@exemple.ca.'))
    const out = await runGuardedIntakeTurn(ctx, history, rules)
    expect(out?.turn.reply).toBe(smsFr.safeReply(ctx))
    expect(out?.turn.callerName).toBe('Marie')
    expect(out?.refusals).toEqual(['contact', 'contact'])
  })

  it('a price that keeps coming back gets the price sentence', async () => {
    parse
      .mockResolvedValueOnce(answer('Ça coûte 90 $.'))
      .mockResolvedValueOnce(answer('Environ 100 $.'))
    const out = await runGuardedIntakeTurn(ctx, history, rules)
    expect(out?.turn.reply).toBe(smsFr.priceLater(ctx))
  })

  it('keeps the first turn when the rewrite fails', async () => {
    parse
      .mockResolvedValueOnce(answer('Appelez le 438 555-9999.'))
      .mockRejectedValueOnce(new Error('overloaded'))
    const out = await runGuardedIntakeTurn(ctx, history, rules)
    expect(out?.turn.reply).toBe(smsFr.safeReply(ctx))
    expect(out?.refusals).toEqual(['contact'])
  })

  it('is null when the model cannot be used', async () => {
    parse.mockRejectedValueOnce(new Error('overloaded'))
    await expect(runGuardedIntakeTurn(ctx, history, rules)).resolves.toBeNull()
  })
})
