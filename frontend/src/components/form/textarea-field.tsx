import { useId } from 'react'
import type { ComponentProps } from 'react'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '#/components/ui/field'
import { Textarea } from '#/components/ui/textarea'
import { useFieldContext } from './form-context'
import { toFieldErrors } from './text-field'

type Props = {
  label: string
  description?: string
  // Shows « 12 / 300 » under the box.
  maxLength?: number
} & Omit<
  ComponentProps<typeof Textarea>,
  'id' | 'name' | 'value' | 'onChange' | 'onBlur' | 'maxLength'
>

export function TextareaField({
  label,
  description,
  maxLength,
  ...props
}: Props) {
  const field = useFieldContext<string>()
  const id = useId()
  const invalid = !field.state.meta.isValid

  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Textarea
        id={id}
        name={field.name}
        value={field.state.value}
        onBlur={field.handleBlur}
        onChange={(event) => field.handleChange(event.target.value)}
        aria-invalid={invalid}
        {...props}
      />
      {(description || maxLength) && (
        <FieldDescription className="flex justify-between gap-3">
          <span>{description}</span>
          {maxLength && (
            <span className="tabular-nums">
              {field.state.value.length} / {maxLength}
            </span>
          )}
        </FieldDescription>
      )}
      {invalid && (
        <FieldError errors={toFieldErrors(field.state.meta.errors)} />
      )}
    </Field>
  )
}
