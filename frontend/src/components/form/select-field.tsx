import { useId } from 'react'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '#/components/ui/field'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '#/components/ui/select'
import { useFieldContext } from './form-context'
import { toFieldErrors } from './text-field'

export type SelectOption<T extends string> = { value: T; label: string }

type Props<T extends string> = {
  label: string
  options: readonly SelectOption<T>[]
  description?: string
  disabled?: boolean
  className?: string
}

// A shadcn Select bound to a TanStack Form string field.
export function SelectField<T extends string>({
  label,
  options,
  description,
  disabled,
  className,
}: Props<T>) {
  const field = useFieldContext<T>()
  const id = useId()
  const invalid = !field.state.meta.isValid

  return (
    <Field data-invalid={invalid} className={className}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select
        name={field.name}
        value={field.state.value}
        disabled={disabled}
        onValueChange={(value) => field.handleChange(value as T)}
      >
        <SelectTrigger id={id} className="w-full" aria-invalid={invalid}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value}>
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {description && <FieldDescription>{description}</FieldDescription>}
      {invalid && (
        <FieldError errors={toFieldErrors(field.state.meta.errors)} />
      )}
    </Field>
  )
}
