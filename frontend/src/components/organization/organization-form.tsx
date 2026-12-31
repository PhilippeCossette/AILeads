import { useState } from 'react'
import type { ReactNode } from 'react'
import { StepActions } from '#/components/onboarding/step-layout'
import type {
  CreateOrganizationInput,
  OrganizationResponse,
} from 'backend/src/contracts/organization'
import { FormAlert } from '#/components/form/form-alert'
import { useAppForm } from '#/components/form/form'
import {
  FieldDescription,
  FieldGroup,
  FieldLegend,
  FieldSet,
} from '#/components/ui/field'
import { Switch } from '#/components/ui/switch'
import { ApiError } from '#/lib/api'
import { submitHandler } from '#/lib/form-submit'
import {
  organizationFormSchema,
  toDayRows,
  toOrganizationInput,
} from '#/lib/forms/organization'
import { t } from '#/lib/i18n'

type Props = {
  initial: OrganizationResponse | null
  submitLabel: string
  onSubmit: (input: CreateOrganizationInput) => Promise<void>
  // Onboarding: a Back button, shown before Continue in a footer row.
  secondaryAction?: ReactNode
}

const DAY_INDEXES = [0, 1, 2, 3, 4, 5, 6] as const

// Business name + one opening range per day. Used by onboarding and settings.
export function OrganizationForm({
  initial,
  submitLabel,
  onSubmit,
  secondaryAction,
}: Props) {
  const [error, setError] = useState<string | null>(null)

  const form = useAppForm({
    defaultValues: {
      name: initial?.name ?? '',
      days: toDayRows(initial?.hours ?? null),
    },
    validators: { onSubmit: organizationFormSchema },
    onSubmit: async ({ value }) => {
      setError(null)
      try {
        await onSubmit(toOrganizationInput(value))
      } catch (err) {
        setError(err instanceof ApiError ? err.message : t.common.serverError)
      }
    },
  })

  return (
    <form
      onSubmit={submitHandler(form)}
      noValidate
      className="flex flex-col gap-6"
    >
      <form.AppField name="name">
        {(field) => (
          <field.TextField
            label={t.organization.nameLabel}
            placeholder={t.organization.namePlaceholder}
            autoComplete="organization"
          />
        )}
      </form.AppField>

      <FieldSet>
        <FieldLegend>{t.organization.hoursLegend}</FieldLegend>
        <FieldDescription>{t.organization.hoursDescription}</FieldDescription>
        <FieldGroup className="gap-3">
          {DAY_INDEXES.map((i) => (
            <form.Field key={i} name={`days[${i}].open`}>
              {(openField) => {
                const dayName = t.organization.days[i + 1]
                return (
                  <div className="bg-card flex flex-col gap-3 rounded-lg border p-3 sm:flex-row sm:items-start">
                    <div className="flex items-center justify-between gap-3 sm:w-44 sm:pt-7">
                      <span className="text-sm font-medium">{dayName}</span>
                      <label className="flex items-center gap-2 text-sm">
                        <Switch
                          checked={openField.state.value}
                          onCheckedChange={(checked) =>
                            openField.handleChange(checked)
                          }
                          aria-label={`${dayName} : ${t.organization.open}`}
                        />
                        {openField.state.value
                          ? t.organization.open
                          : t.organization.closed}
                      </label>
                    </div>
                    {openField.state.value && (
                      <div className="grid flex-1 grid-cols-2 gap-3">
                        <form.AppField name={`days[${i}].opensAt`}>
                          {(field) => (
                            <field.TextField
                              label={t.organization.opensAt}
                              type="time"
                            />
                          )}
                        </form.AppField>
                        <form.AppField name={`days[${i}].closesAt`}>
                          {(field) => (
                            <field.TextField
                              label={t.organization.closesAt}
                              type="time"
                            />
                          )}
                        </form.AppField>
                      </div>
                    )}
                  </div>
                )
              }}
            </form.Field>
          ))}
        </FieldGroup>
      </FieldSet>

      {error && <FormAlert>{error}</FormAlert>}
      {secondaryAction ? (
        <StepActions>
          {secondaryAction}
          <form.AppForm>
            <form.SubmitButton
              label={submitLabel}
              pendingLabel={t.common.saving}
              size="lg"
              className="h-11 w-full sm:w-auto"
            />
          </form.AppForm>
        </StepActions>
      ) : (
        <form.AppForm>
          <form.SubmitButton
            label={submitLabel}
            pendingLabel={t.common.saving}
            className="self-start"
          />
        </form.AppForm>
      )}
    </form>
  )
}
