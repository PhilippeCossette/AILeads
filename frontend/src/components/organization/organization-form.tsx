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
  // Onboarding also asks for the trade.
  askTrade?: boolean
}

const DAY_INDEXES = [0, 1, 2, 3, 4, 5, 6] as const

// Business name + one opening range per day. Used by onboarding and settings.
export function OrganizationForm({
  initial,
  submitLabel,
  onSubmit,
  secondaryAction,
  askTrade = false,
}: Props) {
  const [error, setError] = useState<string | null>(null)

  const form = useAppForm({
    defaultValues: {
      name: initial?.name ?? '',
      trade: initial?.trade ?? '',
      days: toDayRows(initial?.hours ?? null),
    },
    validators: { onSubmit: organizationFormSchema },
    onSubmit: async ({ value }) => {
      setError(null)
      try {
        await onSubmit({
          ...toOrganizationInput(value),
          ...(askTrade && { trade: value.trade.trim() || null }),
        })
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
      {askTrade && (
        <form.AppField name="trade">
          {(field) => (
            <field.TextField
              label={t.business.trade}
              placeholder={t.business.tradePlaceholder}
              autoComplete="off"
            />
          )}
        </form.AppField>
      )}

      <FieldSet>
        <FieldLegend>{t.organization.hoursLegend}</FieldLegend>
        <FieldDescription>{t.organization.hoursDescription}</FieldDescription>
        {/* One line per day: name, open switch, then the two times. */}
        <FieldGroup className="bg-card gap-0 divide-y rounded-xl border">
          {DAY_INDEXES.map((i) => (
            <form.Field key={i} name={`days[${i}].open`}>
              {(openField) => {
                const dayName = t.organization.days[i + 1]
                const open = openField.state.value
                return (
                  <div className="flex min-h-14 flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5">
                    <span className="w-20 text-sm font-medium">{dayName}</span>
                    <label className="text-muted-foreground flex w-24 items-center gap-2 text-sm">
                      <Switch
                        checked={open}
                        onCheckedChange={(checked) =>
                          openField.handleChange(checked)
                        }
                        aria-label={`${dayName} : ${t.organization.open}`}
                      />
                      {open ? t.organization.open : t.organization.closed}
                    </label>
                    {open && (
                      <div className="flex flex-1 basis-56 items-start gap-2 sm:max-w-sm">
                        <form.AppField name={`days[${i}].opensAt`}>
                          {(field) => (
                            <field.TextField
                              hideLabel
                              label={`${dayName} : ${t.organization.opensAt}`}
                              type="time"
                              className="h-9"
                            />
                          )}
                        </form.AppField>
                        <span
                          aria-hidden="true"
                          className="text-muted-foreground pt-2"
                        >
                          –
                        </span>
                        <form.AppField name={`days[${i}].closesAt`}>
                          {(field) => (
                            <field.TextField
                              hideLabel
                              label={`${dayName} : ${t.organization.closesAt}`}
                              type="time"
                              className="h-9"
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
