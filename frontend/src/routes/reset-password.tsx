import { Link, createFileRoute } from '@tanstack/react-router'
import { AuthLayout } from '#/components/auth/auth-layout'
import { ResetPasswordForm } from '#/components/auth/reset-password-form'
import { FormAlert } from '#/components/form/form-alert'
import { t } from '#/lib/i18n'

// Better Auth redirects here with ?token=… (valid) or ?error=INVALID_TOKEN.
export const Route = createFileRoute('/reset-password')({
  validateSearch: (search: Record<string, unknown>): { token?: string } =>
    typeof search.token === 'string' && search.token.length > 0
      ? { token: search.token }
      : {},
  component: ResetPasswordPage,
})

function ResetPasswordPage() {
  const { token } = Route.useSearch()

  return (
    <AuthLayout title={t.resetPassword.title}>
      {token ? (
        <ResetPasswordForm token={token} />
      ) : (
        <>
          <FormAlert>{t.resetPassword.invalidLink}</FormAlert>
          <Link
            to="/forgot-password"
            className="text-foreground text-center text-sm font-medium underline underline-offset-4"
          >
            {t.resetPassword.requestNewLink}
          </Link>
        </>
      )}
    </AuthLayout>
  )
}
