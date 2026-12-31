import type { LeadListItem } from 'backend/src/contracts/lead'
import { Phone } from 'lucide-react'
import { initials } from '#/lib/initials'
import { cn } from '#/lib/utils'

// Initials when the caller gave a name, a phone icon otherwise.
export function LeadAvatar({
  lead,
  className,
}: {
  lead: Pick<LeadListItem, 'callerName' | 'urgent'>
  className?: string
}) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-bold',
        lead.urgent
          ? 'bg-destructive/10 text-destructive'
          : 'bg-accent text-accent-foreground',
        className,
      )}
    >
      {lead.callerName ? (
        initials(lead.callerName)
      ) : (
        <Phone className="size-4" />
      )}
    </span>
  )
}
