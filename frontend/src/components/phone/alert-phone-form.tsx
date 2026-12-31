import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { FormAlert } from '#/components/form/form-alert'
import { useAppForm } from '#/components/form/form'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import type { PhoneNumberResponse } from 'backend/src/contracts/phone-number'
import { requestAlertPhoneCode, verifyAlertPhone } from '#/lib/api'
import { submitHandler } from '#/lib/form-submit'
import { alertPhoneFormSchema, verifyCodeFormSchema } from '#/lib/forms/phone'
import { t } from '#/lib/i18n'
import { formatPhoneNumber } from '#/lib/phone'
import { phoneNumberQuery } from '#/lib/queries'
import { phoneErrorMessage } from './phone-errors'

type Props = { alertPhone: PhoneNumberResponse['alertPhone'] }

// Step 1: enter the cell → we text a code. Step 2: enter the code.
export function AlertPhoneForm({ alertPhone }: Props) {
  const [editing, setEditing] = useState(!alertPhone?.verified)
  const [codeSentTo, setCodeSentTo] = useState<string | null>(null)

  if (alertPhone?.verified && !editing) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-medium">
          {formatPhoneNumber(alertPhone.e164)}
        </span>
        <Badge variant="success">{t.phone.verified}</Badge>
        <Button variant="outline" size="sm" onClick={() => setEditing(true)}>
          {t.phone.change}
        </Button>
      </div>
    )
  }

  if (codeSentTo) {
    return (
      <VerifyCodeStep
        phone={codeSentTo}
        onVerified={() => {
          setCodeSentTo(null)
          setEditing(false)
        }}
        onChangeNumber={() => setCodeSentTo(null)}
      />
    )
  }

  return (
    <PhoneStep
      initialPhone={alertPhone ? formatPhoneNumber(alertPhone.e164) : ''}
      onCodeSent={setCodeSentTo}
    />
  )
}

function PhoneStep({
  initialPhone,
  onCodeSent,
}: {
  initialPhone: string
  onCodeSent: (phone: string) => void
}) {
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)

  const form = useAppForm({
    defaultValues: { phone: initialPhone },
    validators: { onSubmit: alertPhoneFormSchema },
    onSubmit: async ({ value }) => {
      setError(null)
      const phone = value.phone.trim()
      try {
        await requestAlertPhoneCode({ phone })
        // The saved cell is now unverified until the code is entered.
        await queryClient.invalidateQueries({
          queryKey: phoneNumberQuery.queryKey,
        })
        onCodeSent(phone)
      } catch (err) {
        setError(
          phoneErrorMessage(err, {
            400: t.phone.errors.invalidPhone,
            409: t.phone.needNumberFirst,
            429: t.phone.errors.tooManyCodes,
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
      <form.AppField name="phone">
        {(field) => (
          <field.TextField
            label={t.phone.alertPhoneLabel}
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder={t.phone.alertPhonePlaceholder}
          />
        )}
      </form.AppField>
      {error && <FormAlert>{error}</FormAlert>}
      <form.AppForm>
        <form.SubmitButton
          variant="strong"
          label={t.phone.sendCode}
          className="self-start"
        />
      </form.AppForm>
    </form>
  )
}

function VerifyCodeStep({
  phone,
  onVerified,
  onChangeNumber,
}: {
  phone: string
  onVerified: () => void
  onChangeNumber: () => void
}) {
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)

  const form = useAppForm({
    defaultValues: { code: '' },
    validators: { onSubmit: verifyCodeFormSchema },
    onSubmit: async ({ value }) => {
      setError(null)
      try {
        const settings = await verifyAlertPhone({ code: value.code.trim() })
        queryClient.setQueryData(phoneNumberQuery.queryKey, settings)
        toast.success(t.phone.phoneVerified)
        onVerified()
      } catch (err) {
        setError(phoneErrorMessage(err, { 400: t.phone.errors.invalidCode }))
      }
    },
  })

  return (
    <form
      onSubmit={submitHandler(form)}
      noValidate
      className="flex flex-col gap-4"
    >
      <FormAlert tone="success">{t.phone.codeSent(phone)}</FormAlert>
      <form.AppField name="code">
        {(field) => (
          <field.TextField
            label={t.phone.codeLabel}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            className="w-32"
          />
        )}
      </form.AppField>
      {error && <FormAlert>{error}</FormAlert>}
      <div className="flex flex-wrap gap-2">
        <form.AppForm>
          <form.SubmitButton variant="strong" label={t.phone.verify} />
        </form.AppForm>
        <Button type="button" variant="ghost" onClick={onChangeNumber}>
          {t.phone.useAnotherNumber}
        </Button>
      </div>
    </form>
  )
}
