import { useId } from 'react'
import { Field, FieldTitle } from '#/components/ui/field'
import { ChoiceChips } from './choice-chips'
import type { Choice } from './choice-chips'
import { useFieldContext } from './form-context'

// Choice chips bound to a TanStack Form string field.
export function ChoiceField<T extends string>({
  label,
  options,
}: {
  label: string
  options: readonly Choice<T>[]
}) {
  const field = useFieldContext<T>()
  const labelId = useId()
  return (
    <Field>
      <FieldTitle id={labelId}>{label}</FieldTitle>
      <ChoiceChips
        labelId={labelId}
        value={field.state.value}
        options={options}
        onChange={field.handleChange}
      />
    </Field>
  )
}
