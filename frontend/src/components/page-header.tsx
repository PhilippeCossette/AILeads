import type { ReactNode } from 'react'

// Page title with a one-line subtitle, as on the dashboard.
export function PageHeader({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children?: ReactNode
}) {
  return (
    <header className="flex flex-col gap-1">
      {children}
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
      {description && (
        <p className="text-muted-foreground text-sm sm:text-base">
          {description}
        </p>
      )}
    </header>
  )
}
