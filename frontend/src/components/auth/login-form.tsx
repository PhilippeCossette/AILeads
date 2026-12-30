import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { FormAlert } from '#/components/form/form-alert'
import { useAppForm } from '#/components/form/form'
import { FieldGroup } from '#/components/ui/field'
import { authClient } from '#/lib/auth-client'
import { authErrorMessage } from '#/lib/auth-errors'
import { submitHandler } from '#/lib/form-submit'
import { loginSchema } from '#/lib/forms/auth'
import { t } from '#/lib/i18n'
import { meQuery } from '#/lib/queries'

// redirectTo: a same-site path checked by the /auth route (safeRedirectPath).
export function LoginForm({ redirectTo }: { redirectTo?: string }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null)

  const form = useAppForm({
    defaultValues: { email: '', password: '' },
    validators: { onSubmit: loginSchema },
    onSubmit: async ({ value }) => {
      setError(null)
      setUnverifiedEmail(null)
      const email = value.email.trim()
      const result = await authClient.signIn.email({
        email,
        password: value.password,
      })
      if (result.error) {
        if (result.error.code === 'EMAIL_NOT_VERIFIED')
          setUnverifiedEmail(email)
        setError(authErrorMessage(result.error))
        return
      }
      await queryClient.invalidateQueries({ queryKey: meQuery.queryKey })
      await navigate({ href: redirectTo ?? '/' })
    },
  })

  return (
    <form
      onSubmit={submitHandler(form)}
      noValidate
      className="flex flex-col gap-4"
    >
      <FieldGroup>
        <form.AppField name="email">
          {(field) => (
            <field.TextField
              label={t.auth.fields.email}
              type="email"
              autoComplete="email"
            />
          )}
        </form.AppField>
        <form.AppField name="password">
          {(field) => (
            <field.TextField
              label={t.auth.fields.password}
              type="password"
              autoComplete="current-password"
            />
          )}
        </form.AppField>
      </FieldGroup>
      {error && <FormAlert>{error}</FormAlert>}
      {unverifiedEmail && (
        <Link
          to="/verify-email"
          search={{ email: unverifiedEmail }}
          className="text-sm underline"
        >
          {t.auth.resendVerification}
        </Link>
      )}
      <form.AppForm>
        <form.SubmitButton label={t.auth.submit.login} className="w-full" />
      </form.AppForm>
      <Link
        to="/forgot-password"
        className="text-muted-foreground text-center text-sm underline"
      >
        {t.auth.forgotPasswordLink}
      </Link>
    </form>
  )
}
