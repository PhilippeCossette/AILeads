import { useId, useState } from 'react'
import type { LeadDraft, LeadResponse } from 'backend/src/contracts/lead'
import { FormAlert } from '#/components/form/form-alert'
import { useAppForm } from '#/components/form/form'
import { toFieldErrors } from '#/components/form/text-field'
import { Button } from '#/components/ui/button'
import { Field, FieldError, FieldLabel } from '#/components/ui/field'
import { Label } from '#/components/ui/label'
import { Separator } from '#/components/ui/separator'
import { Switch } from '#/components/ui/switch'
import { Textarea } from '#/components/ui/textarea'
import { ApiError } from '#/lib/api'
import { submitHandler } from '#/lib/form-submit'
import { applyDraft, leadFormSchema, toLeadFormValues } from '#/lib/forms/lead'
import type { LeadFormValues } from '#/lib/forms/lead'
import { t } from '#/lib/i18n'
import { DictationBox } from './dictation-box'

type Props = {
  lead?: LeadResponse // absent = a new lead
  dictation?: boolean
  onSubmit: (values: LeadFormValues) => Promise<void>
  onCancel: () => void
}

function errorMessage(error: unknown): string {
  if (error instanceof ApiError && error.status === 400) {
    return t.leadForm.invalidPhone
  }
  if (error instanceof ApiError && error.status === 409) {
    return t.leadForm.conversationOpen
  }
  return t.common.serverError
}

// One form for adding and editing a lead.
export function LeadForm({
  lead,
  dictation = false,
  onSubmit,
  onCancel,
}: Props) {
  const jobId = useId()
  const urgentId = useId()
  const [error, setError] = useState<string | null>(null)
  // Details the AI doubts, with the value it doubted: the hint goes away as
  // soon as he changes them.
  const [doubts, setDoubts] = useState<{
    address?: string
    callbackTime?: string
  }>({})
  const phoneLocked = lead?.intakeStatus === 'in_progress'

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
    form.setFieldValue('callerPhone', values.callerPhone)
    form.setFieldValue('callerName', values.callerName)
    form.setFieldValue('address', values.address)
    form.setFieldValue('jobDescription', values.jobDescription)
    form.setFieldValue('callbackTime', values.callbackTime)
    form.setFieldValue('urgent', values.urgent)
    setDoubts(
      Object.fromEntries(draft.toCheck.map((key) => [key, values[key]])),
    )
  }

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
        <form.AppField name="callbackTime">
          {(field) => (
            <field.TextField
              label={t.lead.callback}
              autoComplete="off"
              placeholder={t.leadForm.callbackPlaceholder}
              description={
                field.state.value && field.state.value === doubts.callbackTime
                  ? t.leadForm.toCheckTime
                  : undefined
              }
            />
          )}
        </form.AppField>
        <form.Field name="urgent">
          {(field) => (
            <div className="flex items-center gap-3">
              <Switch
                id={urgentId}
                checked={field.state.value}
                onCheckedChange={(checked) => field.handleChange(checked)}
              />
              <Label htmlFor={urgentId}>{t.leadForm.urgent}</Label>
            </div>
          )}
        </form.Field>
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
