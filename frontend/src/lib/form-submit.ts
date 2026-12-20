import type { FormEvent } from 'react'

// <form onSubmit={submitHandler(form)}>: prevent the browser submit, let TanStack Form run.
export function submitHandler(form: { handleSubmit: () => Promise<void> }) {
  return (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()
    void form.handleSubmit()
  }
}
