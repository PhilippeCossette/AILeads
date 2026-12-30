import { describe, expect, it } from 'vitest'
import { authErrorMessage } from './auth-errors'

describe('authErrorMessage', () => {
  it.each([
    ['INVALID_EMAIL_OR_PASSWORD', 'Courriel ou mot de passe invalide.'],
    ['USER_ALREADY_EXISTS', 'Un compte existe déjà avec ce courriel.'],
    [
      'EMAIL_NOT_VERIFIED',
      'Vous devez confirmer votre adresse courriel avant de vous connecter.',
    ],
    ['INVALID_TOKEN', 'Ce lien n’est pas valide ou a déjà été utilisé.'],
    ['INVALID_PASSWORD', 'Mot de passe invalide.'],
  ])('maps %s to French', (code, message) => {
    expect(authErrorMessage({ code })).toBe(message)
  })

  it('handles rate limiting', () => {
    expect(authErrorMessage({ status: 429 })).toMatch(/Trop de tentatives/)
  })

  it('falls back to a generic message', () => {
    expect(authErrorMessage({ code: 'SOMETHING_NEW' })).toBe(
      'Une erreur est survenue. Veuillez réessayer.',
    )
    expect(authErrorMessage({})).toBe(
      'Une erreur est survenue. Veuillez réessayer.',
    )
  })
})
