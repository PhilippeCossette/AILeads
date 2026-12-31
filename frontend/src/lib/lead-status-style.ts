import type { LeadStatus } from 'backend/src/contracts/lead'

// One color per status, used by pills, dots and the filter. Amber flags a new
// lead; the others stay neutral. Coral is kept for main actions. Always with the word.
export const LEAD_STATUS_STYLE = {
  new: {
    dot: 'bg-warning',
    pill: 'bg-warning/25 text-foreground ring-warning/40',
  },
  contacted: {
    dot: 'bg-foreground/50',
    pill: 'bg-secondary text-foreground ring-border',
  },
  won: {
    dot: 'bg-success',
    pill: 'bg-success/12 text-foreground ring-success/25',
  },
  lost: {
    dot: 'bg-muted-foreground',
    pill: 'bg-muted text-muted-foreground ring-border',
  },
} satisfies Record<LeadStatus, { dot: string; pill: string }>
