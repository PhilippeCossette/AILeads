import { useId } from 'react'
import type { ComponentProps } from 'react'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '#/components/ui/field'
import { Input } from '#/components/ui/input'
import { useFieldContext } from './form-context'

type TextFieldProps = {
  label: string
  description?: string
  // Compact rows (opening hours): the label stays for screen readers.
  hideLabel?: boolean
} & Omit<
  ComponentProps<typeof Input>,
  'id' | 'name' | 'value' | 'onChange' | 'onBlur'
>

// Zod (Standard Schema) issues have a `message`; plain strings are also allowed.
export function toFieldErrors(errors: unknown[]): { message?: string }[] {
  return errors.map((error) =>
    typeof error === 'string'
      ? { message: error }
      : typeof error === 'object' && error !== null && 'message' in error
        ? { message: String(error.message) }
        : { message: undefined },
  )
}

export function TextField({
  label,
  description,
  hideLabel = false,
  ...inputProps
}: TextFieldProps) {
  const field = useFieldContext<string>()
  const id = useId()
  const invalid = !field.state.meta.isValid

  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={id} className={hideLabel ? 'sr-only' : undefined}>
        {label}
      </FieldLabel>
      <Input
        id={id}
        name={field.name}
        value={field.state.value}
        onBlur={field.handleBlur}
        onChange={(event) => field.handleChange(event.target.value)}
        aria-invalid={invalid}
        {...inputProps}
      />
      {description && <FieldDescription>{description}</FieldDescription>}
      {invalid && (
        <FieldError errors={toFieldErrors(field.state.meta.errors)} />
      )}
    </Field>
  )
}
