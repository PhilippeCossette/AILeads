import { t } from '#/lib/i18n'
import { cn } from '#/lib/utils'

// Mark: a speech bubble with a phone wave, in the primary color.
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-lg shadow-sm',
        className,
      )}
    >
      <svg viewBox="0 0 24 24" fill="none" className="size-[60%]">
        <path
          d="M4 6.5A2.5 2.5 0 016.5 4h11A2.5 2.5 0 0120 6.5v7a2.5 2.5 0 01-2.5 2.5H11l-4.5 4v-4h0A2.5 2.5 0 014 13.5z"
          fill="currentColor"
          opacity="0.25"
        />
        <path
          d="M8.5 9.5c.8 1.7 2.2 3 3.9 3.8l1.3-1.3 2 .8v1.9c-4.5 0-8.2-3.7-8.2-8.2h1.9l.8 2z"
          fill="currentColor"
        />
      </svg>
    </span>
  )
}

export function BrandLogo({ className }: { className?: string }) {
  return (
    <span className={cn('flex items-center gap-2.5', className)}>
      <BrandMark />
      <span className="text-foreground text-base font-bold tracking-tight">
        {t.common.appName}
      </span>
    </span>
  )
}
