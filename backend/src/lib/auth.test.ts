import { describe, expect, it, vi } from 'vitest'
import * as organizationService from '../services/organization.service.js'
import { fakeSession } from '../test/session.js'
import { auth } from './auth.js'

vi.mock('../services/organization.service.js')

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
})
