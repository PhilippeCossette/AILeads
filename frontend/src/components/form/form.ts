import { createFormHook } from '@tanstack/react-form'
import { ChoiceField } from './choice-field'
import { fieldContext, formContext } from './form-context'
import { SelectField } from './select-field'
import { SubmitButton } from './submit-button'
import { TextField } from './text-field'
import { TextareaField } from './textarea-field'

// App-wide TanStack Form hook: every form gets the same shadcn field components.
export const { useAppForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { TextField, SelectField, TextareaField, ChoiceField },
  formComponents: { SubmitButton },
})
