import type {
  LeadStatus,
  LeadSummaryResponse,
} from 'backend/src/contracts/lead'
import { Tabs, TabsList, TabsTrigger } from '#/components/ui/tabs'
import { t } from '#/lib/i18n'
import { LEAD_STATUSES, isLeadStatus } from '#/lib/leads'

const ALL = 'all'

type Props = {
  value: LeadStatus | undefined
  // All-time counts; hidden while loading or on error.
  counts: LeadSummaryResponse['byStatus'] | undefined
  onChange: (status: LeadStatus | undefined) => void
}

export function StatusFilter({ value, counts, onChange }: Props) {
  const total = counts
    ? LEAD_STATUSES.reduce((sum, status) => sum + counts[status], 0)
    : undefined
  const label = (text: string, count: number | undefined) =>
    count === undefined ? text : `${text} (${count})`

  return (
    <Tabs
      value={value ?? ALL}
      onValueChange={(next) => onChange(isLeadStatus(next) ? next : undefined)}
    >
      {/* Scrolls sideways on small phones instead of squeezing the labels. */}
      <TabsList className="w-full justify-start overflow-x-auto">
        <TabsTrigger value={ALL}>{label(t.leads.all, total)}</TabsTrigger>
        {LEAD_STATUSES.map((status) => (
          <TabsTrigger key={status} value={status}>
            {label(t.leads.statusPlural[status], counts?.[status])}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  )
}
