import { Link } from '@tanstack/react-router'
import type { LeadListItem } from 'backend/src/contracts/lead'
import { Badge } from '#/components/ui/badge'
import { formatRelativeTime } from '#/lib/date'
import { t } from '#/lib/i18n'
import { formatPhoneNumber } from '#/lib/phone'
import { LeadBadges } from './lead-badges'

export function LeadCard({ lead }: { lead: LeadListItem }) {
  return (
    <Link
      to="/leads/$leadId"
      params={{ leadId: lead.id }}
      className="bg-card hover:bg-muted/50 flex flex-col gap-2 rounded-lg border p-4 transition-colors"
    >
      <div className="flex items-baseline justify-between gap-3">
        <span className="truncate font-semibold">
          {lead.callerName ?? formatPhoneNumber(lead.callerPhone)}
        </span>
        <time
          dateTime={lead.createdAt}
          className="text-muted-foreground shrink-0 text-xs"
        >
          {formatRelativeTime(new Date(lead.createdAt))}
        </time>
      </div>
      <p className="line-clamp-2 text-sm">
        {lead.jobDescription ?? t.leads.noJob}
      </p>
      {lead.address && (
        <p className="text-muted-foreground text-sm">{lead.address}</p>
      )}
      <div className="flex flex-wrap gap-2">
        <Badge variant={lead.status === 'new' ? 'default' : 'outline'}>
          {t.leads.status[lead.status]}
        </Badge>
        <LeadBadges {...lead} showVoicemail />
      </div>
    </Link>
  )
}
