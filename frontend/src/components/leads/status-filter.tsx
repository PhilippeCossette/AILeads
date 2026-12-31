import type {
  LeadStatus,
  LeadSummaryResponse,
} from 'backend/src/contracts/lead'
import { motion, useReducedMotion } from 'motion/react'
import { t } from '#/lib/i18n'
import { LEAD_STATUSES } from '#/lib/leads'
import { cn } from '#/lib/utils'
import { StatusDot } from './lead-status-menu'

type Props = {
  value: LeadStatus | undefined
  // All-time counts; hidden while loading or on error.
  counts: LeadSummaryResponse['byStatus'] | undefined
  onChange: (status: LeadStatus | undefined) => void
}

// Segmented pills with counts. The highlight slides to the chosen one.
export function StatusFilter({ value, counts, onChange }: Props) {
  const reduceMotion = useReducedMotion()
  const total = counts
    ? LEAD_STATUSES.reduce((sum, status) => sum + counts[status], 0)
    : undefined
  const options = [
    { key: 'all', status: undefined, label: t.leads.all, count: total },
    ...LEAD_STATUSES.map((status) => ({
      key: status,
      status,
      label: t.leads.statusPlural[status],
      count: counts?.[status],
    })),
  ]

  return (
    // Scrolls sideways on small phones instead of squeezing the labels.
    <div
      role="radiogroup"
      aria-label={t.leads.filterLabel}
      className="bg-muted scrollbar-none flex w-fit max-w-full shrink-0 gap-1 overflow-x-auto rounded-xl p-1"
    >
      {options.map((option) => {
        const active = option.status === value
        return (
          <button
            key={option.key}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.status)}
            className={cn(
              'focus-visible:ring-ring relative flex h-8 shrink-0 items-center gap-2 rounded-lg px-3 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:outline-none',
              active
                ? 'text-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {active && (
              <motion.span
                layoutId="status-filter-active"
                aria-hidden="true"
                className="bg-selected absolute inset-0 rounded-lg shadow-sm ring-1 ring-black/5"
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 500, damping: 38 }
                }
              />
            )}
            <span className="relative flex items-center gap-2">
              {option.status && <StatusDot status={option.status} />}
              {option.label}
              {option.count !== undefined && (
                <span
                  className={cn(
                    'rounded-md px-1.5 text-xs tabular-nums',
                    active ? 'bg-muted' : 'bg-background/60',
                  )}
                >
                  {option.count}
                </span>
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}
