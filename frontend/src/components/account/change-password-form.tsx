import { useState } from 'react'
import { toast } from 'sonner'
import { FormAlert } from '#/components/form/form-alert'
import { useAppForm } from '#/components/form/form'
import { FieldGroup } from '#/components/ui/field'
import { authClient } from '#/lib/auth-client'
import { authErrorMessage } from '#/lib/auth-errors'
import { submitHandler } from '#/lib/form-submit'
import { changePasswordSchema } from '#/lib/forms/auth'
import { t } from '#/lib/i18n'

export function ChangePasswordForm() {
  const [error, setError] = useState<string | null>(null)

  const form = useAppForm({
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
    validators: { onSubmit: changePasswordSchema },
    onSubmit: async ({ value, formApi }) => {
      setError(null)
      const result = await authClient.changePassword({
        currentPassword: value.currentPassword,
        newPassword: value.newPassword,
        revokeOtherSessions: true,
      })
      if (result.error) {
        setError(authErrorMessage(result.error))
        return
      }
      formApi.reset()
      toast.success(t.settings.passwordChanged)
    },
  })

  return (
    <form
      onSubmit={submitHandler(form)}
      noValidate
      className="flex flex-col gap-4"
    >
      <FieldGroup>
        <form.AppField name="currentPassword">
          {(field) => (
            <field.TextField
              label={t.auth.fields.currentPassword}
              type="password"
              autoComplete="current-password"
            />
          )}
        </form.AppField>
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
        <form.SubmitButton
          variant="strong"
          label={t.settings.changePasswordSubmit}
          className="self-start"
        />
      </form.AppForm>
    </form>
  )
}
