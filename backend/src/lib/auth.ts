import { betterAuth } from 'better-auth'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { db } from '../db/index.js'
import * as schema from '../db/schema.js'
import {
  changeEmailConfirmationEmail,
  newEmailVerificationEmail,
  resetPasswordEmail,
  verificationEmail,
} from '../services/auth-emails.service.js'
import { sendEmailInBackground } from '../services/email.service.js'
import { deleteOwnedOrganizations } from '../services/organization.service.js'
import { env } from './env.js'

export const auth = betterAuth({
  baseURL: env.BETTER_AUTH_URL,
  basePath: '/api/auth',
  secret: env.BETTER_AUTH_SECRET,
  trustedOrigins: [env.FRONTEND_URL],
  database: drizzleAdapter(db, { provider: 'pg', schema }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    requireEmailVerification: true, // log-in blocked until the email is verified
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      sendEmailInBackground(resetPasswordEmail(user, url))
    },
  },
  emailVerification: {
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
    // Also used for step 2 of an email change. Better Auth then passes the
    // (already verified) user with the NEW address: use the matching wording.
    sendVerificationEmail: async ({ user, url }) => {
      sendEmailInBackground(
        user.emailVerified
          ? newEmailVerificationEmail(user, url)
          : verificationEmail(user, url),
      )
    },
  },
  user: {
    changeEmail: {
      enabled: true,
      // Confirmation goes to the old address; then the new one gets verified.
      sendChangeEmailConfirmation: async ({ user, newEmail, url }) => {
        sendEmailInBackground(changeEmailConfirmationEmail(user, newEmail, url))
      },
    },
    deleteUser: {
      enabled: true, // confirmed by re-entering the password (no email step)
      beforeDelete: async (user) => {
        await deleteOwnedOrganizations(user.id)
      },
    },
  },
  // In-memory for now; production needs shared storage (docs/reminders).
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    customRules: {
      '/sign-in/email': { window: 60, max: 10 },
      '/sign-up/email': { window: 60, max: 5 },
      '/request-password-reset': { window: 60, max: 3 },
      '/send-verification-email': { window: 60, max: 3 },
      '/change-email': { window: 60, max: 3 },
    },
  },
})

export type AuthSession = typeof auth.$Infer.Session
export type AuthUser = AuthSession['user']
