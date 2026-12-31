import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { FormAlert } from '#/components/form/form-alert'
import { useAppForm } from '#/components/form/form'
import { authClient } from '#/lib/auth-client'
import { authErrorMessage } from '#/lib/auth-errors'
import { submitHandler } from '#/lib/form-submit'
import { changeNameSchema } from '#/lib/forms/auth'
import { t } from '#/lib/i18n'
import { meQuery } from '#/lib/queries'

export function NameForm({ name }: { name: string }) {
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)

  const form = useAppForm({
    defaultValues: { name },
    validators: { onSubmit: changeNameSchema },
    onSubmit: async ({ value }) => {
      setError(null)
      const result = await authClient.updateUser({ name: value.name.trim() })
      if (result.error) {
        setError(authErrorMessage(result.error))
        return
      }
      await queryClient.invalidateQueries({ queryKey: meQuery.queryKey })
      toast.success(t.common.saved)
    },
  })

  return (
    <form
      onSubmit={submitHandler(form)}
      noValidate
      className="flex flex-col gap-4"
    >
      <form.AppField name="name">
        {(field) => (
          <field.TextField label={t.auth.fields.name} autoComplete="name" />
        )}
      </form.AppField>
      {error && <FormAlert>{error}</FormAlert>}
      <form.AppForm>
        <form.SubmitButton
          variant="strong"
          label={t.common.save}
          pendingLabel={t.common.saving}
          className="self-start"
        />
      </form.AppForm>
    </form>
  )
}
