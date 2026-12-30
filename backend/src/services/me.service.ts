import type { MeResponse } from '../contracts/me.js'
import type { AuthUser } from '../lib/auth.js'
import { getMeOrganization } from './organization.service.js'

export async function getMe(user: AuthUser): Promise<MeResponse> {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    emailVerified: user.emailVerified,
    organization: await getMeOrganization(user.id),
  }
}
