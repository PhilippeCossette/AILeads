import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { BusinessProfileDraft } from 'backend/src/contracts/business'
import type { OrganizationResponse } from 'backend/src/contracts/organization'
import { toast } from 'sonner'
import { SuggestedField } from '#/components/business/suggestion'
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
import { suggestableProfileFields } from '#/lib/forms/suggestions'
import type { SuggestableProfileField } from '#/lib/forms/suggestions'
import { t } from '#/lib/i18n'
import { organizationQuery } from '#/lib/queries'

const timezoneOptions = timezones.map((value) => ({
  value,
  label: t.business.timezones[value],
}))

// Trade, website, a short description and the time zone of every date.
// draft: what the AI read on his site, for the fields still empty.
export function ProfileForm({
  org,
  draft,
}: {
  org: OrganizationResponse
  draft: BusinessProfileDraft | null
}) {
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)
  // Filled by the AI and not accepted yet: not saved.
  const [suggested, setSuggested] = useState<SuggestableProfileField[]>([])

  const form = useAppForm({
    defaultValues: toProfileFormValues(org),
    validators: { onSubmit: profileFormSchema },
    onSubmit: async ({ value }) => {
      setError(null)
      const pending = (name: SuggestableProfileField) =>
        suggested.includes(name) ? '' : value[name]
      try {
        const updated = await updateOrganization(
          toProfileInput({
            ...value,
            trade: pending('trade'),
            description: pending('description'),
          }),
        )
        queryClient.setQueryData(organizationQuery.queryKey, updated)
        // Suggestions still waiting stay in the form.
        const kept = toProfileFormValues(updated)
        for (const name of suggested) kept[name] = value[name]
        form.reset(kept)
        toast.success(t.common.saved)
      } catch {
        setError(t.business.saveError)
      }
    },
  })

  useEffect(() => {
    if (!draft) return
    const filled = suggestableProfileFields.filter((name) => {
      const value = draft[name]
      if (!value || form.getFieldValue(name).trim()) return false
      form.setFieldValue(name, value)
      return true
    })
    setSuggested(filled)
  }, [draft, form])

  const accept = (name: SuggestableProfileField) =>
    setSuggested((names) => names.filter((other) => other !== name))
  const remove = (name: SuggestableProfileField) => {
    form.setFieldValue(name, '')
    accept(name)
  }

  return (
    <form
      onSubmit={submitHandler(form)}
      noValidate
      className="flex flex-col gap-5"
    >
      <div className="grid gap-5 md:grid-cols-2">
        <SuggestedField
          active={suggested.includes('trade')}
          onAccept={() => accept('trade')}
          onRemove={() => remove('trade')}
        >
          <form.AppField name="trade">
            {(field) => (
              <field.TextField
                label={t.business.trade}
                placeholder={t.business.tradePlaceholder}
                autoComplete="off"
              />
            )}
          </form.AppField>
        </SuggestedField>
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
      <SuggestedField
        active={suggested.includes('description')}
        onAccept={() => accept('description')}
        onRemove={() => remove('description')}
      >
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
      </SuggestedField>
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
      {suggested.length > 0 && (
        <p className="text-muted-foreground text-sm">
          {t.business.suggestionsPending}
        </p>
      )}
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
