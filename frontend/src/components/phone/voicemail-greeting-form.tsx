import { useId, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { FormAlert } from '#/components/form/form-alert'
import { useAppForm } from '#/components/form/form'
import { toFieldErrors } from '#/components/form/text-field'
import { Button } from '#/components/ui/button'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '#/components/ui/field'
import { Textarea } from '#/components/ui/textarea'
import type { PhoneNumberResponse } from 'backend/src/contracts/phone-number'
import { updateVoicemailGreeting } from '#/lib/api'
import { submitHandler } from '#/lib/form-submit'
import {
  VOICEMAIL_GREETING_MAX,
  voicemailGreetingFormSchema,
} from '#/lib/forms/phone'
import { t } from '#/lib/i18n'
import { phoneNumberQuery } from '#/lib/queries'
import { phoneErrorMessage } from './phone-errors'

type Props = Pick<
  PhoneNumberResponse,
  'voicemailGreeting' | 'defaultVoicemailGreeting'
>

export function VoicemailGreetingForm({
  voicemailGreeting,
  defaultVoicemailGreeting,
}: Props) {
  const queryClient = useQueryClient()
  const textareaId = useId()
  const [error, setError] = useState<string | null>(null)

  async function save(greeting: string | null) {
    setError(null)
    try {
      const settings = await updateVoicemailGreeting({ greeting })
      queryClient.setQueryData(phoneNumberQuery.queryKey, settings)
      form.reset({
        greeting:
          settings.voicemailGreeting ?? settings.defaultVoicemailGreeting,
      })
      toast.success(t.phone.greetingSaved)
    } catch (err) {
      setError(phoneErrorMessage(err, {}))
    }
  }

  const form = useAppForm({
    defaultValues: { greeting: voicemailGreeting ?? defaultVoicemailGreeting },
    validators: { onSubmit: voicemailGreetingFormSchema },
    onSubmit: async ({ value }) => {
      const greeting = value.greeting.trim()
      // Saving the default text as-is keeps "default" (it follows the business name).
      await save(greeting === defaultVoicemailGreeting ? null : greeting)
    },
  })

  return (
    <form
      onSubmit={submitHandler(form)}
      noValidate
      className="flex flex-col gap-4"
    >
      <form.Field name="greeting">
        {(field) => {
          const invalid = !field.state.meta.isValid
          return (
            <Field data-invalid={invalid}>
              <FieldLabel htmlFor={textareaId}>
                {t.phone.greetingLabel}
              </FieldLabel>
              <Textarea
                id={textareaId}
                name={field.name}
                rows={4}
                maxLength={VOICEMAIL_GREETING_MAX}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(event) => field.handleChange(event.target.value)}
                aria-invalid={invalid}
              />
              <FieldDescription>
                {t.phone.greetingCount(
                  field.state.value.length,
                  VOICEMAIL_GREETING_MAX,
                )}
              </FieldDescription>
              {invalid && (
                <FieldError errors={toFieldErrors(field.state.meta.errors)} />
              )}
            </Field>
          )
        }}
      </form.Field>
      {error && <FormAlert>{error}</FormAlert>}
      <div className="flex flex-wrap gap-2">
        <form.AppForm>
          <form.SubmitButton
            variant="strong"
            label={t.common.save}
            pendingLabel={t.common.saving}
          />
        </form.AppForm>
        {voicemailGreeting !== null && (
          <Button type="button" variant="outline" onClick={() => save(null)}>
            {t.phone.greetingReset}
          </Button>
        )}
      </div>
    </form>
  )
}
