import { Link, createFileRoute } from '@tanstack/react-router'
import { AuthCard } from '#/components/auth/auth-card'
import { ForgotPasswordForm } from '#/components/auth/forgot-password-form'
import { t } from '#/lib/i18n'

export const Route = createFileRoute('/forgot-password')({
  component: ForgotPasswordPage,
})

function ForgotPasswordPage() {
  return (
    <AuthCard
      title={t.forgotPassword.title}
      description={t.forgotPassword.subtitle}
    >
      <ForgotPasswordForm />
      <Link
        to="/auth"
        search={{ mode: 'login' }}
        className="text-center text-sm underline"
      >
        {t.forgotPassword.backToLogin}
      </Link>
    </AuthCard>
  )
}
