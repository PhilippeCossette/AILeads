import { describe, expect, it } from 'vitest'
import { authErrorMessage } from './auth-errors'

describe('authErrorMessage', () => {
  it('maps Better Auth codes to French', () => {
    expect(authErrorMessage({ code: 'INVALID_EMAIL_OR_PASSWORD' })).toBe(
      'Courriel ou mot de passe invalide.',
    )
    expect(authErrorMessage({ code: 'USER_ALREADY_EXISTS' })).toBe(
      'Un compte existe déjà avec ce courriel.',
    )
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
