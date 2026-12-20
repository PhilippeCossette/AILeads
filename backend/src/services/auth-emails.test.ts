import { describe, expect, it } from 'vitest'
import {
  changeEmailConfirmationEmail,
  resetPasswordEmail,
  verificationEmail,
} from './auth-emails.service.js'

const user = { email: 'jean@example.com', name: 'Jean <b>Tremblay</b>' }
const url =
  'http://localhost:3001/api/auth/verify-email?token=abc&callbackURL=x'

describe('auth emails', () => {
  it('verification email is French, to the user, with the link', () => {
    const email = verificationEmail(user, url)
    expect(email.to).toBe('jean@example.com')
    expect(email.subject).toMatch(/Confirmez votre adresse courriel/)
    expect(email.text).toContain(url)
    expect(email.html).toContain('Confirmer mon courriel')
  })

  it('reset password email contains the link', () => {
    const email = resetPasswordEmail(user, url)
    expect(email.subject).toMatch(/Réinitialiser votre mot de passe/)
    expect(email.text).toContain(url)
  })

  it('change-email confirmation goes to the OLD address and names the new one', () => {
    const email = changeEmailConfirmationEmail(user, 'nouveau@example.com', url)
    expect(email.to).toBe('jean@example.com')
    expect(email.text).toContain('nouveau@example.com')
  })

  it('escapes user-provided text in HTML', () => {
    const email = verificationEmail(user, url)
    expect(email.html).not.toContain('<b>Tremblay</b>')
    expect(email.html).toContain('&lt;b&gt;Tremblay&lt;/b&gt;')
    expect(email.html).toContain('&amp;callbackURL')
  })
})
