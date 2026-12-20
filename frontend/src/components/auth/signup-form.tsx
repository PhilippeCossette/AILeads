import { useState } from 'react'
import { useNavigate } from '@tanstack/react-router'
import { FormAlert } from '#/components/form/form-alert'
import { useAppForm } from '#/components/form/form'
import { FieldGroup } from '#/components/ui/field'
import { authClient } from '#/lib/auth-client'
import { authErrorMessage } from '#/lib/auth-errors'
import { appUrl } from '#/lib/config'
import { submitHandler } from '#/lib/form-submit'
import { signupSchema } from '#/lib/forms/auth'
import { t } from '#/lib/i18n'

export function SignupForm() {
  const navigate = useNavigate()
  const [error, setError] = useState<string | null>(null)

  const form = useAppForm({
    defaultValues: { name: '', email: '', password: '' },
    validators: { onSubmit: signupSchema },
    onSubmit: async ({ value }) => {
      setError(null)
      const email = value.email.trim()
      const result = await authClient.signUp.email({
        name: value.name.trim(),
        email,
        password: value.password,
        // Where the verification link lands (signed in) → step 2 of sign-up.
        callbackURL: appUrl('/onboarding'),
      })
      if (result.error) {
        setError(authErrorMessage(result.error))
        return
      }
      await navigate({ to: '/verify-email', search: { email } })
    },
  })

  return (
    <form
      onSubmit={submitHandler(form)}
      noValidate
      className="flex flex-col gap-4"
    >
      <FieldGroup>
        <form.AppField name="name">
          {(field) => (
            <field.TextField label={t.auth.fields.name} autoComplete="name" />
          )}
        </form.AppField>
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
              autoComplete="new-password"
              description={t.auth.passwordHint}
            />
          )}
        </form.AppField>
      </FieldGroup>
      {error && <FormAlert>{error}</FormAlert>}
      <form.AppForm>
        <form.SubmitButton label={t.auth.submit.signup} className="w-full" />
      </form.AppForm>
    </form>
  )
}
