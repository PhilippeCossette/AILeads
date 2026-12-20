import { useState } from 'react'
import { FormAlert } from '#/components/form/form-alert'
import { useAppForm } from '#/components/form/form'
import { authClient } from '#/lib/auth-client'
import { authErrorMessage } from '#/lib/auth-errors'
import { appUrl } from '#/lib/config'
import { submitHandler } from '#/lib/form-submit'
import { changeEmailSchema } from '#/lib/forms/auth'
import { t } from '#/lib/i18n'

export function ChangeEmailForm({ currentEmail }: { currentEmail: string }) {
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  const form = useAppForm({
    defaultValues: { newEmail: '' },
    validators: { onSubmit: changeEmailSchema },
    onSubmit: async ({ value, formApi }) => {
      setError(null)
      setSent(false)
      // Confirmation goes to the current address, then the new one is verified.
      const result = await authClient.changeEmail({
        newEmail: value.newEmail.trim(),
        // Both links (old address, then new address) come back here.
        callbackURL: appUrl('/settings?emailChange=1'),
      })
      if (result.error) {
        setError(authErrorMessage(result.error))
        return
      }
      formApi.reset()
      setSent(true)
    },
  })

  return (
    <form
      onSubmit={submitHandler(form)}
      noValidate
      className="flex flex-col gap-4"
    >
      <p className="text-muted-foreground text-sm">
        {t.settings.currentEmail(currentEmail)}
      </p>
      <form.AppField name="newEmail">
        {(field) => (
          <field.TextField
            label={t.settings.newEmail}
            type="email"
            autoComplete="email"
          />
        )}
      </form.AppField>
      {error && <FormAlert>{error}</FormAlert>}
      {sent && (
        <FormAlert tone="success">{t.settings.changeEmailSent}</FormAlert>
      )}
      <form.AppForm>
        <form.SubmitButton
          label={t.settings.changeEmailSubmit}
          className="self-start"
        />
      </form.AppForm>
    </form>
  )
}
