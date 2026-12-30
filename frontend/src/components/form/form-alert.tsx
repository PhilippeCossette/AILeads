import type { ReactNode } from 'react'

// Form-level message (server errors or success notes).
export function FormAlert({
  children,
  tone = 'error',
}: {
  children: ReactNode
  tone?: 'error' | 'success'
}) {
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={
        tone === 'error' ? 'text-destructive text-sm' : 'text-sm text-green-700'
      }
    >
      {children}
    </p>
  )
}
