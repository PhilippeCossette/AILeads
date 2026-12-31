import { Link } from '@tanstack/react-router'
import type { LeadListItem } from 'backend/src/contracts/lead'
import { MapPin, Phone } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { formatRelativeTime } from '#/lib/date'
import { t } from '#/lib/i18n'
import { formatPhoneNumber, telHref } from '#/lib/phone'
import { LeadAvatar } from './lead-avatar'
import { LeadBadges } from './lead-badges'
import { LeadStatusMenu } from './lead-status-menu'

// The card is a positioned box with a stretched link behind its content,
// so the status menu and the call button stay separate tap targets.
export function LeadCard({ lead }: { lead: LeadListItem }) {
  const phone = formatPhoneNumber(lead.callerPhone)
  return (
    <article className="group bg-card hover:border-foreground/25 relative flex h-full flex-col gap-3 rounded-xl border p-4 shadow-xs transition-[border-color,box-shadow] hover:shadow-sm">
      <div className="flex items-start gap-3">
        <LeadAvatar lead={lead} />
        <div className="flex min-w-0 flex-1 flex-col">
          <Link
            to="/leads/$leadId"
            params={{ leadId: lead.id }}
            className="text-foreground truncate font-semibold no-underline after:absolute after:inset-0 after:rounded-xl after:content-['']"
          >
            {lead.callerName ?? phone}
          </Link>
          <time
            dateTime={lead.createdAt}
            className="text-muted-foreground text-xs"
          >
            {formatRelativeTime(new Date(lead.createdAt))}
          </time>
        </div>
        <Button
          asChild
          variant="outline"
          size="icon"
          className="relative z-10 size-9 rounded-full"
        >
          <a
            href={telHref(lead.callerPhone)}
            aria-label={t.leads.callClient(phone)}
          >
            <Phone className="size-4" />
          </a>
        </Button>
      </div>

      <p className="line-clamp-2 text-sm">
        {lead.jobDescription ?? (
          <span className="text-muted-foreground italic">{t.leads.noJob}</span>
        )}
      </p>

      {lead.address && (
        <p className="text-muted-foreground flex items-center gap-1.5 text-sm">
          <MapPin className="size-3.5 shrink-0" aria-hidden="true" />
          <span className="truncate">{lead.address}</span>
        </p>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-2 pt-1">
        <div className="relative z-10">
          <LeadStatusMenu leadId={lead.id} status={lead.status} />
        </div>
        <LeadBadges {...lead} showVoicemail />
      </div>
    </article>
  )
}
