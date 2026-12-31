import { Link, useNavigate } from '@tanstack/react-router'
import type { LeadListItem } from 'backend/src/contracts/lead'
import { ChevronRight, Phone } from 'lucide-react'
import { Button } from '#/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table'
import { formatRelativeTime } from '#/lib/date'
import { t } from '#/lib/i18n'
import { formatPhoneNumber, telHref } from '#/lib/phone'
import { LeadAvatar } from './lead-avatar'
import { LeadBadges } from './lead-badges'
import { LeadStatusMenu } from './lead-status-menu'

const c = t.leads.columns

// Desktop list. The whole row opens the lead; the name is the real link,
// so keyboards and screen readers get one clear target per row.
export function LeadTable({ leads }: { leads: LeadListItem[] }) {
  const navigate = useNavigate()

  return (
    <div className="bg-card overflow-hidden rounded-xl border shadow-xs">
      <Table>
        <TableHeader className="bg-muted/50">
          <TableRow className="hover:bg-transparent">
            <TableHead className="text-muted-foreground h-11 pl-4 text-xs font-semibold tracking-wide uppercase">
              {c.client}
            </TableHead>
            <TableHead className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
              {c.job}
            </TableHead>
            <TableHead className="text-muted-foreground hidden text-xs font-semibold tracking-wide uppercase lg:table-cell">
              {c.area}
            </TableHead>
            <TableHead className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
              {c.received}
            </TableHead>
            <TableHead className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
              {c.status}
            </TableHead>
            <TableHead className="w-24 pr-4">
              <span className="sr-only">{c.actions}</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {leads.map((lead) => {
            const phone = formatPhoneNumber(lead.callerPhone)
            return (
              <TableRow
                key={lead.id}
                className="group cursor-pointer"
                onClick={() =>
                  void navigate({
                    to: '/leads/$leadId',
                    params: { leadId: lead.id },
                  })
                }
              >
                <TableCell className="py-3 pl-4">
                  <div className="flex items-center gap-3">
                    <LeadAvatar lead={lead} />
                    <div className="flex min-w-0 flex-col">
                      <Link
                        to="/leads/$leadId"
                        params={{ leadId: lead.id }}
                        onClick={(event) => event.stopPropagation()}
                        className="text-foreground truncate font-semibold no-underline hover:underline"
                      >
                        {lead.callerName ?? phone}
                      </Link>
                      {lead.callerName && (
                        <span className="text-muted-foreground text-xs tabular-nums">
                          {phone}
                        </span>
                      )}
                    </div>
                  </div>
                </TableCell>
                <TableCell className="max-w-[22rem] py-3 whitespace-normal">
                  <p className="line-clamp-1">
                    {lead.jobDescription ?? (
                      <span className="text-muted-foreground italic">
                        {t.leads.noJob}
                      </span>
                    )}
                  </p>
                  <div className="mt-1 flex flex-wrap gap-1.5 empty:hidden">
                    <LeadBadges {...lead} showVoicemail />
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground hidden max-w-[12rem] truncate py-3 lg:table-cell">
                  {lead.address ?? '—'}
                </TableCell>
                <TableCell className="text-muted-foreground py-3">
                  <time dateTime={lead.createdAt}>
                    {formatRelativeTime(new Date(lead.createdAt))}
                  </time>
                </TableCell>
                <TableCell className="py-3">
                  <LeadStatusMenu leadId={lead.id} status={lead.status} />
                </TableCell>
                <TableCell className="py-3 pr-4">
                  <div className="flex items-center justify-end gap-1">
                    <Button
                      asChild
                      variant="ghost"
                      size="icon"
                      className="text-muted-foreground hover:text-foreground size-8"
                    >
                      <a
                        href={telHref(lead.callerPhone)}
                        aria-label={t.leads.callClient(phone)}
                        onClick={(event) => event.stopPropagation()}
                      >
                        <Phone className="size-4" />
                      </a>
                    </Button>
                    <ChevronRight
                      aria-hidden="true"
                      className="text-muted-foreground/50 group-hover:text-foreground size-4 transition-transform group-hover:translate-x-0.5"
                    />
                  </div>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
