import { useState } from 'react'
import { FormAlert } from '#/components/form/form-alert'
import { useAppForm } from '#/components/form/form'
import { FieldGroup } from '#/components/ui/field'
import { authClient } from '#/lib/auth-client'
import { authErrorMessage } from '#/lib/auth-errors'
import { appUrl } from '#/lib/config'
import { submitHandler } from '#/lib/form-submit'
import { forgotPasswordSchema } from '#/lib/forms/auth'
import { t } from '#/lib/i18n'

export function ForgotPasswordForm({
  sent,
  onSent,
}: {
  sent: boolean
  onSent: () => void
}) {
  const [error, setError] = useState<string | null>(null)

  const form = useAppForm({
    defaultValues: { email: '' },
    validators: { onSubmit: forgotPasswordSchema },
    onSubmit: async ({ value }) => {
      setError(null)
      const result = await authClient.requestPasswordReset({
        email: value.email.trim(),
        redirectTo: appUrl('/reset-password'),
      })
      // Same message whether or not the account exists; only rate limits are shown.
      if (result.error?.status === 429) {
        setError(authErrorMessage(result.error))
        return
      }
      onSent()
    },
  })

  if (sent) return <FormAlert tone="success">{t.forgotPassword.sent}</FormAlert>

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
      </FieldGroup>
      {error && <FormAlert>{error}</FormAlert>}
      <form.AppForm>
        <form.SubmitButton label={t.forgotPassword.submit} className="w-full" />
      </form.AppForm>
    </form>
  )
}
