import { createFormHook } from '@tanstack/react-form'
import { fieldContext, formContext } from './form-context'
import { SubmitButton } from './submit-button'
import { TextField } from './text-field'

// App-wide TanStack Form hook: every form gets the same shadcn field components.
export const { useAppForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { TextField },
  formComponents: { SubmitButton },
})
