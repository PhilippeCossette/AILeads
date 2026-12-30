import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { FormAlert } from '#/components/form/form-alert'
import { useAppForm } from '#/components/form/form'
import { Button } from '#/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '#/components/ui/dialog'
import { authClient } from '#/lib/auth-client'
import { authErrorMessage } from '#/lib/auth-errors'
import { submitHandler } from '#/lib/form-submit'
import { deleteAccountSchema } from '#/lib/forms/auth'
import { t } from '#/lib/i18n'

// Deletes the user and the business they own. Confirmed by re-entering the password.
export function DeleteAccountDialog() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)

  const form = useAppForm({
    defaultValues: { password: '' },
    validators: { onSubmit: deleteAccountSchema },
    onSubmit: async ({ value }) => {
      setError(null)
      const result = await authClient.deleteUser({ password: value.password })
      if (result.error) {
        setError(authErrorMessage(result.error))
        return
      }
      queryClient.clear()
      await navigate({ to: '/auth', search: { mode: 'signup' } })
    },
  })

  return (
    <Dialog
      onOpenChange={(open) => {
        if (!open) {
          form.reset()
          setError(null)
        }
      }}
    >
      <DialogTrigger asChild>
        <Button variant="destructive" className="self-start">
          {t.settings.deleteAccount}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <form
          onSubmit={submitHandler(form)}
          noValidate
          className="flex flex-col gap-4"
        >
          <DialogHeader>
            <DialogTitle>{t.settings.deleteConfirmTitle}</DialogTitle>
            <DialogDescription>
              {t.settings.deleteConfirmBody}
            </DialogDescription>
          </DialogHeader>
          <form.AppField name="password">
            {(field) => (
              <field.TextField
                label={t.auth.fields.password}
                type="password"
                autoComplete="current-password"
              />
            )}
          </form.AppField>
          {error && <FormAlert>{error}</FormAlert>}
          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                {t.common.cancel}
              </Button>
            </DialogClose>
            <form.AppForm>
              <form.SubmitButton
                label={t.settings.deleteConfirmSubmit}
                variant="destructive"
              />
            </form.AppForm>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
