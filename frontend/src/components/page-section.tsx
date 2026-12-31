import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '#/lib/utils'

// A titled panel used to group a page's settings or details.
export function PageSection({
  title,
  description,
  icon: Icon,
  action,
  tone = 'default',
  children,
}: {
  title: string
  description?: string
  icon?: LucideIcon
  action?: ReactNode
  tone?: 'default' | 'danger'
  children: ReactNode
}) {
  const danger = tone === 'danger'
  return (
    <section
      className={cn(
        'bg-card flex flex-col gap-5 rounded-xl border p-5 shadow-xs sm:p-6',
        danger && 'border-destructive/30',
      )}
    >
      <header className="flex items-start gap-3">
        {Icon && (
          <span
            className={cn(
              'flex size-8 shrink-0 items-center justify-center rounded-lg',
              danger
                ? 'bg-destructive/10 text-destructive'
                : 'bg-accent text-accent-foreground',
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
          </span>
        )}
        <div className="flex min-h-8 min-w-0 flex-1 flex-col justify-center gap-1">
          <h2 className="leading-tight font-semibold">{title}</h2>
          {description && (
            <p className="text-muted-foreground text-sm">{description}</p>
          )}
        </div>
        {action}
      </header>
      {children}
    </section>
  )
}
