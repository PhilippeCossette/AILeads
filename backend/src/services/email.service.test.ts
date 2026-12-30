import { afterEach, describe, expect, it, vi } from 'vitest'

const email = {
  to: 'a@example.com',
  subject: 'Sujet',
  text: 'Lien',
  html: '<p>Lien</p>',
}

describe('email service (console transport)', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.resetModules()
    vi.restoreAllMocks()
  })

  it('prints the email to the console outside production', async () => {
    const log = vi.spyOn(console, 'info').mockImplementation(() => {})
    const { sendEmail } = await import('./email.service.js')
    await sendEmail(email)
    expect(log).toHaveBeenCalledOnce()
    expect(String(log.mock.calls[0]?.[0])).toContain('a@example.com')
  })

  it('refuses to run in production', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    const { sendEmail } = await import('./email.service.js')
    await expect(sendEmail(email)).rejects.toThrow(/No email provider/)
  })
})
