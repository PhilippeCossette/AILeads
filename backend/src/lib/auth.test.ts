import { describe, expect, it, vi } from 'vitest'
import * as emailService from '../services/email.service.js'
import * as organizationService from '../services/organization.service.js'
import { fakeSession } from '../test/session.js'
import { auth } from './auth.js'

vi.mock('../services/organization.service.js')
vi.mock('../services/email.service.js')

const url = 'http://localhost:3001/api/auth/verify-email?token=abc'

describe('Better Auth config', () => {
  it('blocks log-in until the email is verified', () => {
    expect(auth.options.emailAndPassword.requireEmailVerification).toBe(true)
  })

  it('deleting an account first deletes the organizations the user owns', async () => {
    const { user } = fakeSession('user_42')
    await auth.options.user.deleteUser.beforeDelete(user)
    expect(organizationService.deleteOwnedOrganizations).toHaveBeenCalledWith(
      'user_42',
    )
  })

  it('sign-up (unverified user) gets the sign-up verification email', async () => {
    const { user } = fakeSession()
    await auth.options.emailVerification.sendVerificationEmail({
      user: { ...user, emailVerified: false },
      url,
      token: 'abc',
    })
    expect(emailService.sendEmailInBackground).toHaveBeenLastCalledWith(
      expect.objectContaining({
        subject: expect.stringMatching(/Confirmez votre adresse courriel/),
      }),
    )
  })

  it('email change (verified user, new address) gets the change wording', async () => {
    const { user } = fakeSession()
    await auth.options.emailVerification.sendVerificationEmail({
      user: { ...user, email: 'nouveau@example.com', emailVerified: true },
      url,
      token: 'abc',
    })
    expect(emailService.sendEmailInBackground).toHaveBeenLastCalledWith(
      expect.objectContaining({
        to: 'nouveau@example.com',
        subject: expect.stringMatching(/nouvelle adresse courriel/),
      }),
    )
  })
})
