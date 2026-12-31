import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { OrganizationResponse } from 'backend/src/contracts/organization'
import { toast } from 'sonner'
import { FormAlert } from '#/components/form/form-alert'
import { useAppForm } from '#/components/form/form'
import { updateOrganization } from '#/lib/api'
import { submitHandler } from '#/lib/form-submit'
import {
  DESCRIPTION_MAX,
  profileFormSchema,
  timezones,
  toProfileFormValues,
  toProfileInput,
} from '#/lib/forms/business'
import { t } from '#/lib/i18n'
import { organizationQuery } from '#/lib/queries'

const timezoneOptions = timezones.map((value) => ({
  value,
  label: t.business.timezones[value],
}))

// Trade, website, a short description and the time zone of every date.
export function ProfileForm({ org }: { org: OrganizationResponse }) {
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)

  const form = useAppForm({
    defaultValues: toProfileFormValues(org),
    validators: { onSubmit: profileFormSchema },
    onSubmit: async ({ value }) => {
      setError(null)
      try {
        const updated = await updateOrganization(toProfileInput(value))
        queryClient.setQueryData(organizationQuery.queryKey, updated)
        form.reset(toProfileFormValues(updated))
        toast.success(t.common.saved)
      } catch {
        setError(t.business.saveError)
      }
    },
  })

  return (
    <form
      onSubmit={submitHandler(form)}
      noValidate
      className="flex flex-col gap-5"
    >
      <div className="grid gap-5 md:grid-cols-2">
        <form.AppField name="trade">
          {(field) => (
            <field.TextField
              label={t.business.trade}
              placeholder={t.business.tradePlaceholder}
              autoComplete="off"
            />
          )}
        </form.AppField>
        <form.AppField name="website">
          {(field) => (
            <field.TextField
              label={t.business.website}
              placeholder={t.business.websitePlaceholder}
              type="url"
              inputMode="url"
              autoComplete="url"
            />
          )}
        </form.AppField>
      </div>
      <form.AppField name="description">
        {(field) => (
          <field.TextareaField
            label={t.business.description}
            placeholder={t.business.descriptionPlaceholder}
            maxLength={DESCRIPTION_MAX}
            rows={3}
          />
        )}
      </form.AppField>
      <form.AppField name="timezone">
        {(field) => (
          <field.SelectField
            label={t.business.timezone}
            options={timezoneOptions}
            description={t.business.timezoneHint}
            className="md:max-w-md"
          />
        )}
      </form.AppField>
      {error && <FormAlert>{error}</FormAlert>}
      <form.AppForm>
        <form.SubmitButton
          label={t.common.save}
          pendingLabel={t.common.saving}
          className="self-start"
        />
      </form.AppForm>
    </form>
  )
}
