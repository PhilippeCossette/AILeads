import type { MeResponse } from '../contracts/me.js'
import type { AuthUser } from '../lib/auth.js'
import { getMembershipForUser } from './organization.service.js'

export async function getMe(user: AuthUser): Promise<MeResponse> {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    emailVerified: user.emailVerified,
    organization: await getMembershipForUser(user.id),
  }
}
