import type { ComponentProps } from 'react'
import { Button } from '#/components/ui/button'
import { t } from '#/lib/i18n'
import { useFormContext } from './form-context'

type SubmitButtonProps = {
  label: string
  pendingLabel?: string
} & Omit<ComponentProps<typeof Button>, 'type' | 'disabled' | 'children'>

export function SubmitButton({
  label,
  pendingLabel = t.auth.submitting,
  ...props
}: SubmitButtonProps) {
  const form = useFormContext()
  return (
    <form.Subscribe selector={(state) => state.isSubmitting}>
      {(isSubmitting) => (
        <Button type="submit" disabled={isSubmitting} {...props}>
          {isSubmitting ? pendingLabel : label}
        </Button>
      )}
    </form.Subscribe>
  )
}
