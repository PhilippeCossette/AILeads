import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { LeadDraft, LeadResponse } from 'backend/src/contracts/lead'
import { FormAlert } from '#/components/form/form-alert'
import { useAppForm } from '#/components/form/form'
import { Button } from '#/components/ui/button'
import { ApiError } from '#/lib/api'
import { submitHandler } from '#/lib/form-submit'
import {
  NONE,
  applyDraft,
  callbackKey,
  leadFormSchema,
  leadUrgencies,
  toLeadFormValues,
} from '#/lib/forms/lead'
import type { LeadFormValues } from '#/lib/forms/lead'
import { t } from '#/lib/i18n'
import { servicesQuery } from '#/lib/queries'
import { cn } from '#/lib/utils'
import { CallbackFields } from './callback-fields'

type Props = {
  lead?: LeadResponse // absent = a new lead
  draft?: LeadDraft // what the AI understood, to check
  // In a panel: the buttons stay visible while the form scrolls.
  stickyActions?: boolean
  autoFocus?: boolean
  onChange?: () => void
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

// Easier to tap on phones.
const INPUT_HEIGHT = 'h-11 sm:h-9'

const urgencyOptions = [
  ...leadUrgencies.map((value) => ({ value, label: t.lead.urgency[value] })),
  { value: NONE, label: t.leadForm.notGiven },
]

// One form for adding and editing a lead.
export function LeadForm({
  lead,
  draft,
  stickyActions = false,
  autoFocus = false,
  onChange,
  onSubmit,
  onCancel,
}: Props) {
  const [error, setError] = useState<string | null>(null)
  const phoneLocked = lead?.intakeStatus === 'in_progress'
  const services = useQuery(servicesQuery)

  const [initial] = useState(() => {
    const values = toLeadFormValues(lead ?? null)
    return draft ? applyDraft(values, draft) : values
  })
  // Details the AI doubts: the hint goes away as soon as he changes them.
  const doubtedArea = draft?.toCheck.includes('address')
    ? initial.address
    : null
  const doubtedCallback = draft?.toCheck.includes('callbackTime')
    ? callbackKey(initial)
    : null

  const form = useAppForm({
    defaultValues: initial,
    validators: { onSubmit: leadFormSchema },
    listeners: { onChange: () => onChange?.() },
    onSubmit: async ({ value }) => {
      setError(null)
      try {
        await onSubmit(value)
      } catch (err) {
        setError(errorMessage(err))
      }
    },
  })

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

  const hasServices = serviceOptions.length > 1

  return (
    <form
      onSubmit={submitHandler(form)}
      noValidate
      className="flex flex-col gap-5 sm:gap-4"
    >
      <div className="grid gap-5 sm:grid-cols-2 sm:gap-4">
        <form.AppField name="callerPhone">
          {(field) => (
            <field.TextField
              label={t.leadForm.phone}
              type="tel"
              autoFocus={autoFocus}
              autoComplete="off"
              placeholder={t.leadForm.phonePlaceholder}
              disabled={phoneLocked}
              description={phoneLocked ? t.leadForm.phoneLocked : undefined}
              className={INPUT_HEIGHT}
            />
          )}
        </form.AppField>
        <form.AppField name="callerName">
          {(field) => (
            <field.TextField
              label={t.lead.name}
              autoComplete="off"
              className={INPUT_HEIGHT}
            />
          )}
        </form.AppField>
      </div>
      <form.AppField name="jobDescription">
        {(field) => (
          <field.TextareaField
            label={t.lead.job}
            rows={2}
            placeholder={t.leadForm.jobPlaceholder}
          />
        )}
      </form.AppField>
      <div
        className={cn('grid gap-5 sm:gap-4', hasServices && 'sm:grid-cols-2')}
      >
        <form.AppField name="address">
          {(field) => (
            <field.TextField
              label={t.lead.area}
              autoComplete="off"
              placeholder={t.leadForm.areaPlaceholder}
              className={INPUT_HEIGHT}
              description={
                field.state.value && field.state.value === doubtedArea
                  ? t.leadForm.toCheckArea
                  : undefined
              }
            />
          )}
        </form.AppField>
        {/* Nothing to choose from until he lists his services. */}
        {hasServices && (
          <form.AppField name="serviceId">
            {(field) => (
              <field.SelectField
                label={t.lead.service}
                options={serviceOptions}
              />
            )}
          </form.AppField>
        )}
      </div>
      <form.AppField name="urgency">
        {(field) => (
          <field.ChoiceField
            label={t.lead.urgencyLabel}
            options={urgencyOptions}
          />
        )}
      </form.AppField>
      <form.Subscribe
        selector={(state) => ({
          callbackDate: state.values.callbackDate,
          callbackPeriod: state.values.callbackPeriod,
          callbackCustom: state.values.callbackCustom,
          callbackNote: state.values.callbackNote,
        })}
      >
        {(values) => (
          <CallbackFields
            values={values}
            customLabel={lead?.callbackTime ?? draft?.callbackTime ?? null}
            toCheck={callbackKey(values) === doubtedCallback}
            onDate={(date) => {
              form.setFieldValue('callbackDate', date)
              // A new date: the agreed window no longer applies.
              if (values.callbackCustom) {
                form.setFieldValue('callbackPeriod', 'day')
                form.setFieldValue('callbackCustom', null)
              }
              onChange?.()
            }}
            onPeriod={(period) => {
              form.setFieldValue('callbackPeriod', period)
              onChange?.()
            }}
            onNote={(note) => {
              form.setFieldValue('callbackNote', note)
              onChange?.()
            }}
          />
        )}
      </form.Subscribe>

      {error && <FormAlert>{error}</FormAlert>}
      <div
        className={cn(
          'flex gap-2',
          stickyActions &&
            'bg-card sticky bottom-0 -mx-5 border-t px-5 py-4 sm:-mx-6 sm:justify-end sm:px-6 sm:py-3',
        )}
      >
        <Button
          type="button"
          variant="outline"
          size="lg"
          className={cn(stickyActions && 'h-11 sm:h-10')}
          onClick={onCancel}
        >
          {t.common.cancel}
        </Button>
        <form.AppForm>
          <form.SubmitButton
            label={t.common.save}
            pendingLabel={t.common.saving}
            size="lg"
            className={cn(stickyActions && 'h-11 flex-1 sm:h-10 sm:flex-none')}
          />
        </form.AppForm>
      </div>
    </form>
  )
}
