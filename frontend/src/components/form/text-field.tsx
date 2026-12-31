import { useId, useState } from 'react'
import type { ComponentProps } from 'react'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '#/components/ui/field'
import { Eye, EyeOff } from 'lucide-react'
import { Input } from '#/components/ui/input'
import { t } from '#/lib/i18n'
import { cn } from '#/lib/utils'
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
  // Passwords get a show / hide button, so a typo can be checked.
  const isPassword = inputProps.type === 'password'
  const [shown, setShown] = useState(false)

  const input = (
    <Input
      id={id}
      name={field.name}
      value={field.state.value}
      onBlur={field.handleBlur}
      onChange={(event) => field.handleChange(event.target.value)}
      aria-invalid={invalid}
      {...inputProps}
      type={isPassword && shown ? 'text' : inputProps.type}
      className={cn(inputProps.className, isPassword && 'pr-12')}
    />
  )

  return (
    <Field data-invalid={invalid}>
      <FieldLabel htmlFor={id} className={hideLabel ? 'sr-only' : undefined}>
        {label}
      </FieldLabel>
      {isPassword ? (
        <div className="relative">
          {input}
          <button
            type="button"
            onClick={() => setShown((value) => !value)}
            aria-label={shown ? t.auth.hidePassword : t.auth.showPassword}
            aria-pressed={shown}
            aria-controls={id}
            className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/60 absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-md outline-none focus-visible:ring-[3px]"
          >
            {shown ? (
              <EyeOff className="size-4" aria-hidden="true" />
            ) : (
              <Eye className="size-4" aria-hidden="true" />
            )}
          </button>
        </div>
      ) : (
        input
      )}
      {description && <FieldDescription>{description}</FieldDescription>}
      {invalid && (
        <FieldError errors={toFieldErrors(field.state.meta.errors)} />
      )}
    </Field>
  )
}
