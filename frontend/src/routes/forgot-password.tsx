import { Link, createFileRoute } from '@tanstack/react-router'
import { AuthLayout } from '#/components/auth/auth-layout'
import { ForgotPasswordForm } from '#/components/auth/forgot-password-form'
import { t } from '#/lib/i18n'

export const Route = createFileRoute('/forgot-password')({
  component: ForgotPasswordPage,
})

function ForgotPasswordPage() {
  return (
    <AuthLayout
      title={t.forgotPassword.title}
      description={t.forgotPassword.subtitle}
    >
      <ForgotPasswordForm />
      <Link
        to="/auth"
        search={{ mode: 'login' }}
        className="text-muted-foreground hover:text-foreground text-center text-sm"
      >
        {t.forgotPassword.backToLogin}
      </Link>
    </AuthLayout>
  )
}
