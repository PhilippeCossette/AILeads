import { describe, expect, it } from 'vitest'
import {
  isFaithfulCleanup,
  transcriptionHints,
  wordErrorRate,
  words,
} from './transcript-rules.js'

const source = {
  businessName: 'Plomberie Gagnon',
  ownerFirstName: 'Gabrielle',
  trade: 'Plombier',
  services: [{ name: 'Chauffe-eau' }, { name: 'Débouchage, drain' }],
  serviceCities: ['Blainville', 'Laval'],
}

describe('transcriptionHints', () => {
  it('puts the business words first, then the common ones, once each', () => {
    expect(transcriptionHints(source, 'Laval, Montréal, chauffe-eau')).toBe(
      'Plomberie Gagnon, Gabrielle, Plombier, Chauffe-eau, Débouchage drain, Blainville, Laval, Montréal',
    )
  })

  it('skips empty and too-long phrases', () => {
    const hints = transcriptionHints(
      {
        ...source,
        ownerFirstName: null,
        trade: '  ',
        services: [{ name: 'x'.repeat(101) }],
      },
      '',
    )
    expect(hints).toBe('Plomberie Gagnon, Blainville, Laval')
  })

  it('stops at 500 hints', () => {
    const many = Array.from({ length: 600 }, (_, i) => `mot${i}`).join(', ')
    expect(transcriptionHints(source, many).split(', ')).toHaveLength(500)
  })
})

describe('words', () => {
  it('lower-cases and drops punctuation', () => {
    expect(words("Chauffe-eau, l'évier!")).toEqual([
      'chauffe',
      'eau',
      'l',
      'évier',
    ])
  })
})

describe('isFaithfulCleanup', () => {
  const raw =
    'bonjour cest marie tremblay a blanc ville mon chauffe oh coule rappeler moi demain'

  it('accepts fixed names and punctuation', () => {
    expect(
      isFaithfulCleanup(
        raw,
        "Bonjour, c'est Marie Tremblay à Blainville. Mon chauffe-eau coule, rappelez-moi demain.",
      ),
    ).toBe(true)
  })

  it('refuses an answer that adds content', () => {
    expect(
      isFaithfulCleanup(
        raw,
        `${raw} et j'ai aussi une fuite dans la toiture depuis trois semaines au deuxième étage de la maison`,
      ),
    ).toBe(false)
  })

  it('refuses a summary', () => {
    expect(isFaithfulCleanup(raw, 'Chauffe-eau qui coule.')).toBe(false)
  })

  it('refuses a rewrite in other words', () => {
    expect(
      isFaithfulCleanup(
        raw,
        'Salut ici madame Tremblay de Blainville notre réservoir fuit appelez svp vite',
      ),
    ).toBe(false)
  })

  it('refuses an empty answer', () => {
    expect(isFaithfulCleanup(raw, ' ')).toBe(false)
  })
})

describe('wordErrorRate', () => {
  it('is 0 for the same words, whatever the punctuation', () => {
    expect(
      wordErrorRate('Mon chauffe-eau coule.', 'mon chauffe eau coule'),
    ).toBe(0)
  })

  it('counts substitutions, insertions and deletions per reference word', () => {
    // 1 substitution (blanc → blainville) + 1 insertion (ville), over 4 words.
    expect(
      wordErrorRate('Marie à Blainville demain', 'marie à blanc ville demain'),
    ).toBe(0.5)
    expect(wordErrorRate('un deux trois quatre', 'un trois')).toBe(0.5)
  })
})
