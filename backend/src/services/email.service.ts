import { env } from '../lib/env.js'

export type Email = {
  to: string
  subject: string
  text: string
  html: string
}

// TEMPORARY: prints emails to the backend console instead of sending them.
// Replace with Resend before launch — see docs/reminders/README.md.
export async function sendEmail(email: Email): Promise<void> {
  if (env.NODE_ENV === 'production') {
    throw new Error('No email provider configured (console transport only)')
  }
  console.info(
    [
      '',
      '──────── EMAIL (console transport) ────────',
      `To:      ${email.to}`,
      `Subject: ${email.subject}`,
      '',
      email.text,
      '───────────────────────────────────────────',
      '',
    ].join('\n'),
  )
}

// Auth emails are sent without awaiting so response time doesn't reveal
// whether an account exists. Errors are logged, never thrown to the caller.
export function sendEmailInBackground(email: Email): void {
  sendEmail(email).catch((err: unknown) => {
    console.error('Failed to send email', err)
  })
}
