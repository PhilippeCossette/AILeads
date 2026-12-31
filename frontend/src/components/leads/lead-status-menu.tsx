import type { LeadStatus } from 'backend/src/contracts/lead'
import { Check, ChevronDown } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import { useUpdateLeadStatus } from '#/hooks/use-update-lead-status'
import { t } from '#/lib/i18n'
import { LEAD_STATUS_STYLE } from '#/lib/lead-status-style'
import { LEAD_STATUSES } from '#/lib/leads'
import { cn } from '#/lib/utils'

export function StatusDot({ status }: { status: LeadStatus }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'size-2 shrink-0 rounded-full',
        LEAD_STATUS_STYLE[status].dot,
      )}
    />
  )
}

// The status pill doubles as the switch: one tap opens the four choices.
// Used inside clickable rows and cards, so it never lets the click through.
export function LeadStatusMenu({
  leadId,
  status,
}: {
  leadId: string
  status: LeadStatus
}) {
  const mutation = useUpdateLeadStatus(leadId)
  const shown = mutation.isPending ? mutation.variables : status
  const label = t.leads.status[shown]

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={t.leads.changeStatus(label)}
        disabled={mutation.isPending}
        onClick={(event) => event.stopPropagation()}
        className={cn(
          'focus-visible:ring-ring inline-flex h-7 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold ring-1 transition-colors ring-inset hover:brightness-95 focus-visible:ring-2 focus-visible:outline-none disabled:opacity-70',
          LEAD_STATUS_STYLE[shown].pill,
        )}
      >
        <StatusDot status={shown} />
        {label}
        <ChevronDown className="size-3 opacity-60" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="w-44"
        onClick={(event) => event.stopPropagation()}
      >
        {LEAD_STATUSES.map((option) => (
          <DropdownMenuItem
            key={option}
            className="gap-2 py-2"
            onSelect={() => {
              if (option !== status) mutation.mutate(option)
            }}
          >
            <StatusDot status={option} />
            <span className="flex-1">{t.leads.status[option]}</span>
            {option === shown && <Check className="size-4" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
