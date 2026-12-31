import { t } from '#/lib/i18n'
import { cn } from '#/lib/utils'

type PogneMarkProps = {
  className?: string
  title?: string
}

// The P alone. It closes on a dot: the lead. The P follows the text color;
// the dot is always coral. Never redrawn: the shape comes from the brand files.
export function PogneMark({ className, title }: PogneMarkProps) {
  return (
    <svg
      viewBox="-1 -1 88 112"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <path
        fill="currentColor"
        d="M0 99L0 43A43 43 0 1 1 43 86A11 11 0 0 1 43 64A21 21 0 1 0 22 43L22 99A11 11 0 0 1 0 99Z"
      />
      <circle data-pogne-dot cx="43" cy="43" r="12" fill="var(--primary)" />
    </svg>
  )
}

// The full logo, in its light or dark version. Under 88 px wide, use the P.
export function BrandLogo({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex h-8 shrink-0', className)}>
      <img
        src="/brand/pogne-logo-fond-clair.svg"
        alt={t.common.appName}
        className="h-full w-auto dark:hidden"
      />
      <img
        src="/brand/pogne-logo-fond-fonce.svg"
        alt={t.common.appName}
        className="hidden h-full w-auto dark:block"
      />
    </span>
  )
}
