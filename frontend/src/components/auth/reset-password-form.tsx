import { useState } from 'react'
import { Link } from '@tanstack/react-router'
import { FormAlert } from '#/components/form/form-alert'
import { useAppForm } from '#/components/form/form'
import { Button } from '#/components/ui/button'
import { FieldGroup } from '#/components/ui/field'
import { authClient } from '#/lib/auth-client'
import { authErrorMessage } from '#/lib/auth-errors'
import { submitHandler } from '#/lib/form-submit'
import { resetPasswordSchema } from '#/lib/forms/auth'
import { t } from '#/lib/i18n'

export function ResetPasswordForm({ token }: { token: string }) {
  const [done, setDone] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const form = useAppForm({
    defaultValues: { newPassword: '', confirmPassword: '' },
    validators: { onSubmit: resetPasswordSchema },
    onSubmit: async ({ value }) => {
      setError(null)
      const result = await authClient.resetPassword({
        newPassword: value.newPassword,
        token,
      })
      if (result.error) {
        setError(authErrorMessage(result.error))
        return
      }
      setDone(true)
    },
  })

  if (done) {
    return (
      <div className="flex flex-col gap-4">
        <FormAlert tone="success">{t.resetPassword.success}</FormAlert>
        <Button asChild>
          <Link to="/auth" search={{ mode: 'login' }}>
            {t.resetPassword.goToLogin}
          </Link>
        </Button>
      </div>
    )
  }

  return (
    <form
      onSubmit={submitHandler(form)}
      noValidate
      className="flex flex-col gap-4"
    >
      <FieldGroup>
        <form.AppField name="newPassword">
          {(field) => (
            <field.TextField
              label={t.auth.fields.newPassword}
              type="password"
              autoComplete="new-password"
              description={t.auth.passwordHint}
            />
          )}
        </form.AppField>
        <form.AppField name="confirmPassword">
          {(field) => (
            <field.TextField
              label={t.auth.fields.confirmPassword}
              type="password"
              autoComplete="new-password"
            />
          )}
        </form.AppField>
      </FieldGroup>
      {error && <FormAlert>{error}</FormAlert>}
      <form.AppForm>
        <form.SubmitButton label={t.resetPassword.submit} className="w-full" />
      </form.AppForm>
    </form>
  )
}
