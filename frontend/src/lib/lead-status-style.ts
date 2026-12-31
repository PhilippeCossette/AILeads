import type { LeadStatus } from 'backend/src/contracts/lead'

// One color per status, used by pills, dots and the filter.
export const LEAD_STATUS_STYLE = {
  new: {
    dot: 'bg-info',
    pill: 'bg-info-soft text-blue-800 ring-info/20 dark:text-blue-200',
  },
  contacted: {
    dot: 'bg-amber-500',
    pill: 'bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-500/15 dark:text-amber-200',
  },
  won: {
    dot: 'bg-success',
    pill: 'bg-success-soft text-emerald-800 ring-emerald-600/20 dark:text-emerald-200',
  },
  lost: {
    dot: 'bg-zinc-400',
    pill: 'bg-muted text-muted-foreground ring-zinc-500/20',
  },
} satisfies Record<LeadStatus, { dot: string; pill: string }>
