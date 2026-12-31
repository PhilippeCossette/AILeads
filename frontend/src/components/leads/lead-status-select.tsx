import type { LeadStatus } from 'backend/src/contracts/lead'
import { ToggleGroup, ToggleGroupItem } from '#/components/ui/toggle-group'
import { useUpdateLeadStatus } from '#/hooks/use-update-lead-status'
import { t } from '#/lib/i18n'
import { LEAD_STATUSES, isLeadStatus } from '#/lib/leads'
import { StatusDot } from './lead-status-menu'

type Props = { leadId: string; status: LeadStatus }

// Lead page: the four statuses side by side, one tap to change.
export function LeadStatusSelect({ leadId, status }: Props) {
  const mutation = useUpdateLeadStatus(leadId)
  const shown = mutation.isPending ? mutation.variables : status

  return (
    <div className="flex flex-col gap-2">
      <span className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
        {t.leads.statusLabel}
      </span>
      <ToggleGroup
        type="single"
        variant="outline"
        value={shown}
        disabled={mutation.isPending}
        aria-label={t.leads.statusLabel}
        className="w-full sm:w-auto"
        onValueChange={(next) => {
          // Radix sends '' when the active item is tapped again.
          if (isLeadStatus(next) && next !== status) mutation.mutate(next)
        }}
      >
        {LEAD_STATUSES.map((option) => (
          <ToggleGroupItem
            key={option}
            value={option}
            className="data-[state=on]:bg-accent data-[state=on]:text-accent-foreground h-10 flex-1 gap-2 px-4 sm:flex-none"
          >
            <StatusDot status={option} />
            {t.leads.status[option]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}
