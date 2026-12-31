import { describe, expect, it } from 'vitest'
import { MAX_REPLY_LENGTH, checkReply, looksEnglish } from './reply-guard.js'
import type { GuardRules } from './reply-guard.js'

const rules: GuardRules = {
  services: [
    {
      id: 'a',
      name: 'Fuite',
      offered: true,
      priceMin: 150,
      priceMax: 250,
      priceUnit: 'job',
      note: null,
    },
  ],
  allowedPhones: ['+15145550000', '+14505551234'],
  website: 'https://www.renotremblay.ca/',
  callerTexts: ["Bonjour, j'ai une fuite sous l'évier"],
}

describe('checkReply', () => {
  it('lets a normal reply through', () => {
    for (const reply of [
      'Une fuite sous l’évier, je comprends. À quel nom est la demande?',
      'Pour une fuite, c’est entre 150 $ et 250 $ pour le travail, à confirmer avec lui.',
      'Il vous rappellera demain entre 12 h et 17 h.',
      'Vous pouvez aussi appeler le 514 555-0000.',
      'Est-ce bien le (450) 555-1234?',
      'Vous trouverez nos services sur renotremblay.ca.',
      'Si vous êtes en danger, appelez le 911.',
    ]) {
      expect(checkReply(reply, rules), reply).toBeNull()
    }
  })

  it('refuses a reply that is too long', () => {
    expect(checkReply('a'.repeat(MAX_REPLY_LENGTH + 1), rules)).toBe('too_long')
  })

  it('refuses a price he never entered', () => {
    expect(checkReply('Ça coûte environ 90 $.', rules)).toBe('unknown_price')
  })

  it('refuses links, emails and other phone numbers', () => {
    for (const reply of [
      'Écrivez à info@renotremblay.ca.',
      'Voyez https://autre-site.com/promo.',
      'Allez sur www.homedepot.ca pour les pièces.',
      'Appelez plutôt le 438 555-9999.',
      'Rejoignez-nous au 1-800-555-0199.',
    ]) {
      expect(checkReply(reply, rules), reply).toBe('contact')
    }
  })

  it('refuses a promised visit time', () => {
    for (const reply of [
      'Parfait, je serai là à 9 h.',
      'Il passera demain matin.',
      'Un technicien arrivera dans 30 minutes.',
      'Il viendra lundi.',
    ]) {
      expect(checkReply(reply, rules), reply).toBe('time_promise')
    }
  })

  it('refuses English to a French caller, allows it to an English one', () => {
    const reply = 'Thanks! What is your name and when can we call you back?'
    expect(checkReply(reply, rules)).toBe('language')
    expect(
      checkReply(reply, {
        ...rules,
        callerTexts: ['Hi, I have a leak under the sink'],
      }),
    ).toBeNull()
  })
})

describe('looksEnglish', () => {
  it('tells French from English', () => {
    expect(looksEnglish('Bonjour, merci pour votre message')).toBe(false)
    expect(looksEnglish('Hello, thanks for your message')).toBe(true)
    // A French text with an English word or two.
    expect(looksEnglish('Merci, le call est noté pour demain')).toBe(false)
  })
})
