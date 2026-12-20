import { useId, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { FormAlert } from '#/components/form/form-alert'
import { useAppForm } from '#/components/form/form'
import { Field, FieldLabel } from '#/components/ui/field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import { provisionPhoneNumber } from '#/lib/api'
import { submitHandler } from '#/lib/form-submit'
import { QUEBEC_AREA_CODES } from '#/lib/forms/phone'
import { t } from '#/lib/i18n'
import { phoneNumberQuery } from '#/lib/queries'
import { phoneErrorMessage } from './phone-errors'

type AreaCode = (typeof QUEBEC_AREA_CODES)[number]

function isAreaCode(value: string): value is AreaCode {
  return (QUEBEC_AREA_CODES as readonly string[]).includes(value)
}

export function ProvisionNumberForm() {
  const queryClient = useQueryClient()
  const selectId = useId()
  const [error, setError] = useState<string | null>(null)

  const form = useAppForm({
    defaultValues: { areaCode: '514' as AreaCode },
    onSubmit: async ({ value }) => {
      setError(null)
      try {
        const settings = await provisionPhoneNumber({
          areaCode: value.areaCode,
        })
        queryClient.setQueryData(phoneNumberQuery.queryKey, settings)
        toast.success(t.phone.numberReady)
      } catch (err) {
        setError(
          phoneErrorMessage(err, {
            403: t.phone.devOnly,
            409: t.phone.noNumberAvailable,
          }),
        )
      }
    },
  })

  return (
    <form
      onSubmit={submitHandler(form)}
      noValidate
      className="flex flex-col gap-4"
    >
      <form.Field name="areaCode">
        {(field) => (
          <Field>
            <FieldLabel htmlFor={selectId}>{t.phone.areaCode}</FieldLabel>
            <Select
              value={field.state.value}
              onValueChange={(value) => {
                if (isAreaCode(value)) field.handleChange(value)
              }}
            >
              <SelectTrigger id={selectId} className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {QUEBEC_AREA_CODES.map((code) => (
                  <SelectItem key={code} value={code}>
                    {code}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}
      </form.Field>
      {error && <FormAlert>{error}</FormAlert>}
      <form.AppForm>
        <form.SubmitButton
          label={t.phone.getNumber}
          pendingLabel={t.phone.gettingNumber}
          className="self-start"
        />
      </form.AppForm>
    </form>
  )
}
