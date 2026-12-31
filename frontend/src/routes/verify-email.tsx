import { useEffect, useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import { AuthLayout } from '#/components/auth/auth-layout'
import { FormAlert } from '#/components/form/form-alert'
import { Button } from '#/components/ui/button'
import { authClient } from '#/lib/auth-client'
import { authErrorMessage } from '#/lib/auth-errors'
import { appUrl } from '#/lib/config'
import { t } from '#/lib/i18n'

const COOLDOWN_SECONDS = 60

export const Route = createFileRoute('/verify-email')({
  validateSearch: (search: Record<string, unknown>): { email?: string } =>
    typeof search.email === 'string' ? { email: search.email } : {},
  component: VerifyEmailPage,
})

function VerifyEmailPage() {
  const { email } = Route.useSearch()
  const [cooldown, setCooldown] = useState(0)
  const [message, setMessage] = useState<{
    tone: 'error' | 'success'
    text: string
  } | null>(null)

  useEffect(() => {
    if (cooldown <= 0) return
    const timer = setTimeout(() => setCooldown((s) => s - 1), 1000)
    return () => clearTimeout(timer)
  }, [cooldown])

  async function resend() {
    if (!email) return
    setMessage(null)
    const result = await authClient.sendVerificationEmail({
      email,
      callbackURL: appUrl('/onboarding'),
    })
    if (result.error) {
      setMessage({ tone: 'error', text: authErrorMessage(result.error) })
      return
    }
    setMessage({ tone: 'success', text: t.verifyEmail.resent })
    setCooldown(COOLDOWN_SECONDS)
  }

  return (
    <AuthLayout title={t.verifyEmail.title} illustration="courriel-envoye">
      <p className="text-sm">
        {email ? t.verifyEmail.body(email) : t.verifyEmail.bodyNoEmail}
      </p>
      {message && <FormAlert tone={message.tone}>{message.text}</FormAlert>}
      {email && (
        <Button variant="outline" onClick={resend} disabled={cooldown > 0}>
          {cooldown > 0
            ? t.verifyEmail.resendIn(cooldown)
            : t.verifyEmail.resend}
        </Button>
      )}
      <Link
        to="/auth"
        search={{ mode: 'login' }}
        className="text-muted-foreground hover:text-foreground text-center text-sm"
      >
        {t.verifyEmail.backToLogin}
      </Link>
    </AuthLayout>
  )
}
