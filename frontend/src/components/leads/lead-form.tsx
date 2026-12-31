import { useId, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { LeadDraft, LeadResponse } from 'backend/src/contracts/lead'
import { FormAlert } from '#/components/form/form-alert'
import { useAppForm } from '#/components/form/form'
import { toFieldErrors } from '#/components/form/text-field'
import { Button } from '#/components/ui/button'
import { Field, FieldError, FieldLabel } from '#/components/ui/field'
import { Separator } from '#/components/ui/separator'
import { Textarea } from '#/components/ui/textarea'
import { ApiError } from '#/lib/api'
import { submitHandler } from '#/lib/form-submit'
import {
  NONE,
  applyDraft,
  callbackKey,
  callbackPeriods,
  leadFormSchema,
  leadUrgencies,
  toLeadFormValues,
} from '#/lib/forms/lead'
import type { CallbackPeriod, LeadFormValues } from '#/lib/forms/lead'
import { t } from '#/lib/i18n'
import { servicesQuery } from '#/lib/queries'
import { DictationBox } from './dictation-box'

type Props = {
  lead?: LeadResponse // absent = a new lead
  dictation?: boolean
  onSubmit: (values: LeadFormValues) => Promise<void>
  onCancel: () => void
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 400) {
    return error.message === 'Unknown service'
      ? t.leadForm.unknownService
      : t.leadForm.invalidPhone
  }
  if (error instanceof ApiError && error.status === 409) {
    return t.leadForm.conversationOpen
  }
  return t.common.serverError
}

const urgencyOptions = [
  { value: NONE, label: t.leadForm.notGiven },
  ...leadUrgencies.map((value) => ({ value, label: t.lead.urgency[value] })),
]

// « Comme convenu » only for a window that is none of the periods.
function periodOptions(withCustom: boolean) {
  const periods: CallbackPeriod[] = withCustom
    ? [...callbackPeriods, 'custom']
    : [...callbackPeriods]
  return periods.map((value) => ({
    value,
    label: t.leadForm.callbackPeriods[value],
  }))
}

// One form for adding and editing a lead.
export function LeadForm({
  lead,
  dictation = false,
  onSubmit,
  onCancel,
}: Props) {
  const jobId = useId()
  const [error, setError] = useState<string | null>(null)
  // Details the AI doubts, with the value it doubted: the hint goes away as
  // soon as he changes them.
  const [doubts, setDoubts] = useState<{
    address?: string
    callbackTime?: string
  }>({})
  const phoneLocked = lead?.intakeStatus === 'in_progress'
  const services = useQuery(servicesQuery)

  const form = useAppForm({
    defaultValues: toLeadFormValues(lead ?? null),
    validators: { onSubmit: leadFormSchema },
    onSubmit: async ({ value }) => {
      setError(null)
      try {
        await onSubmit(value)
      } catch (err) {
        setError(errorMessage(err))
      }
    },
  })

  function fill(draft: LeadDraft) {
    const values = applyDraft(form.state.values, draft)
    for (const key of Object.keys(values) as (keyof LeadFormValues)[]) {
      form.setFieldValue(key, values[key])
    }
    setDoubts({
      ...(draft.toCheck.includes('address') && { address: values.address }),
      ...(draft.toCheck.includes('callbackTime') && {
        callbackTime: callbackKey(values),
      }),
    })
  }

  // The service a lead points to stays listed even if it was renamed away.
  const serviceOptions = [
    { value: NONE, label: t.leadForm.notGiven },
    ...(services.data?.services ?? []).map((service) => ({
      value: service.id,
      label: service.name,
    })),
    ...(lead?.serviceId &&
    lead.serviceName &&
    !services.data?.services.some((s) => s.id === lead.serviceId)
      ? [{ value: lead.serviceId, label: lead.serviceName }]
      : []),
  ]

  return (
    <div className="flex flex-col gap-6">
      {dictation && (
        <>
          <DictationBox onDraft={fill} />
          <Separator />
        </>
      )}
      <form
        onSubmit={submitHandler(form)}
        noValidate
        className="flex flex-col gap-4"
      >
        <form.AppField name="callerPhone">
          {(field) => (
            <field.TextField
              label={t.leadForm.phone}
              type="tel"
              autoComplete="off"
              placeholder={t.leadForm.phonePlaceholder}
              disabled={phoneLocked}
              description={phoneLocked ? t.leadForm.phoneLocked : undefined}
            />
          )}
        </form.AppField>
        <form.AppField name="callerName">
          {(field) => (
            <field.TextField label={t.lead.name} autoComplete="off" />
          )}
        </form.AppField>
        <form.AppField name="address">
          {(field) => (
            <field.TextField
              label={t.lead.area}
              autoComplete="off"
              description={
                field.state.value && field.state.value === doubts.address
                  ? t.leadForm.toCheckArea
                  : undefined
              }
            />
          )}
        </form.AppField>
        <form.Field name="jobDescription">
          {(field) => {
            const invalid = !field.state.meta.isValid
            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor={jobId}>{t.lead.job}</FieldLabel>
                <Textarea
                  id={jobId}
                  name={field.name}
                  rows={3}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  aria-invalid={invalid}
                />
                {invalid && (
                  <FieldError errors={toFieldErrors(field.state.meta.errors)} />
                )}
              </Field>
            )
          }}
        </form.Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <form.AppField name="urgency">
            {(field) => (
              <field.SelectField
                label={t.lead.urgencyLabel}
                options={urgencyOptions}
                description={t.leadForm.urgencyHint}
              />
            )}
          </form.AppField>
          <form.AppField name="serviceId">
            {(field) => (
              <field.SelectField
                label={t.lead.service}
                options={serviceOptions}
                disabled={services.isPending}
                description={
                  services.data?.services.length === 0
                    ? t.leadForm.noServices
                    : undefined
                }
              />
            )}
          </form.AppField>
        </div>

        <form.Subscribe
          selector={(state) => ({
            key: callbackKey(state.values),
            hasDate: state.values.callbackDate !== '',
            custom: state.values.callbackCustom !== null,
          })}
        >
          {({ key, hasDate, custom }) => (
            <div className="flex flex-col gap-2">
              <div className="grid gap-4 sm:grid-cols-2">
                <form.AppField
                  name="callbackDate"
                  listeners={{
                    // A new date: the agreed window no longer applies.
                    onChange: () => {
                      if (form.getFieldValue('callbackPeriod') !== 'custom')
                        return
                      form.setFieldValue('callbackPeriod', 'day')
                      form.setFieldValue('callbackCustom', null)
                    },
                  }}
                >
                  {(field) => (
                    <field.TextField
                      label={t.leadForm.callbackDate}
                      type="date"
                      description={
                        hasDate ? undefined : t.leadForm.callbackDateHint
                      }
                    />
                  )}
                </form.AppField>
                {hasDate ? (
                  <form.AppField name="callbackPeriod">
                    {(field) => (
                      <field.SelectField
                        label={t.leadForm.callbackPeriod}
                        options={periodOptions(custom)}
                      />
                    )}
                  </form.AppField>
                ) : (
                  <form.AppField name="callbackNote">
                    {(field) => (
                      <field.TextField
                        label={t.leadForm.callbackNote}
                        autoComplete="off"
                        placeholder={t.leadForm.callbackNotePlaceholder}
                      />
                    )}
                  </form.AppField>
                )}
              </div>
              {custom && lead?.callbackTime && (
                <p className="text-muted-foreground text-sm">
                  {lead.callbackTime}
                </p>
              )}
              {key === doubts.callbackTime && (
                <p className="text-warning text-sm">{t.leadForm.toCheckTime}</p>
              )}
            </div>
          )}
        </form.Subscribe>

        {error && <FormAlert>{error}</FormAlert>}
        <div className="flex flex-wrap gap-2">
          <form.AppForm>
            <form.SubmitButton
              label={t.common.save}
              pendingLabel={t.common.saving}
            />
          </form.AppForm>
          <Button type="button" variant="outline" onClick={onCancel}>
            {t.common.cancel}
          </Button>
        </div>
      </form>
    </div>
  )
}
