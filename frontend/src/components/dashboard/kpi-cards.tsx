import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type {
  LeadStatus,
  LeadSummaryResponse,
} from 'backend/src/contracts/lead'
import type { Plan } from 'backend/src/contracts/organization'
import { CalendarDays, PhoneCall, PhoneIncoming, Trophy } from 'lucide-react'
import { animate, useReducedMotion } from 'motion/react'
import { Progress } from '#/components/ui/progress'
import { Skeleton } from '#/components/ui/skeleton'
import { t } from '#/lib/i18n'
import { planLeadLimit, winRate } from '#/lib/plans'
import { cn } from '#/lib/utils'

const k = t.dashboard.kpi

type Props = {
  summary: LeadSummaryResponse | undefined
  plan: Plan | null
  onFilter: (status: LeadStatus) => void
}

export function KpiCards({ summary, plan, onFilter }: Props) {
  if (!summary) {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-36 rounded-xl" />
        ))}
      </div>
    )
  }

  const { byStatus, monthCount, missedCallsMonth } = summary
  const limit = planLeadLimit(plan)
  const rate = winRate(byStatus.won, byStatus.lost)

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <SavedCallsCard count={missedCallsMonth} />
      <Kpi
        icon={PhoneCall}
        label={k.toCall}
        value={byStatus.new}
        hint={k.toCallHint(byStatus.new)}
        highlight={byStatus.new > 0}
        onClick={() => onFilter('new')}
      />
      <Kpi
        icon={Trophy}
        label={k.won}
        value={byStatus.won}
        hint={rate === null ? k.wonNone : k.wonRate(rate)}
        onClick={() => onFilter('won')}
      />
      <Kpi
        icon={CalendarDays}
        label={k.month}
        value={monthCount}
        hint={limit ? k.usage(monthCount, limit) : k.trial}
      >
        {limit && (
          <Progress
            value={Math.min(100, (monthCount / limit) * 100)}
            aria-label={k.usage(monthCount, limit)}
            className="mt-3 h-1.5"
          />
        )}
      </Kpi>
    </div>
  )
}

// The headline: what the app saved him this month.
function SavedCallsCard({ count }: { count: number }) {
  return (
    <div className="from-primary relative overflow-hidden rounded-xl bg-gradient-to-br to-indigo-700 p-5 text-white shadow-md sm:col-span-2 lg:col-span-1">
      <div
        aria-hidden="true"
        className="absolute -top-10 -right-10 size-36 rounded-full bg-white/10"
      />
      <div
        aria-hidden="true"
        className="absolute -right-4 -bottom-14 size-28 rounded-full bg-white/5"
      />
      <div className="relative flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm font-semibold text-white/90">
          <PhoneIncoming className="size-4" aria-hidden="true" />
          {k.saved}
        </span>
        <span className="rounded-full bg-white/15 px-2 py-0.5 text-xs font-medium">
          {k.savedBadge}
        </span>
      </div>
      <p className="relative mt-3 text-4xl font-extrabold tracking-tight tabular-nums">
        <CountUp value={count} />
      </p>
      <p className="relative mt-1 text-sm text-white/80">
        {k.savedHint(count)}
      </p>
    </div>
  )
}

function Kpi({
  icon: Icon,
  label,
  value,
  hint,
  highlight = false,
  onClick,
  children,
}: {
  icon: typeof PhoneCall
  label: string
  value: number
  hint: string
  highlight?: boolean
  onClick?: () => void
  children?: ReactNode
}) {
  const body = (
    <>
      <span className="text-muted-foreground flex items-center gap-2 text-sm font-medium">
        <span
          className={cn(
            'flex size-7 items-center justify-center rounded-lg',
            highlight
              ? 'bg-primary text-primary-foreground'
              : 'bg-accent text-accent-foreground',
          )}
        >
          <Icon className="size-4" aria-hidden="true" />
        </span>
        {label}
      </span>
      <span className="mt-3 block text-3xl font-bold tracking-tight tabular-nums">
        <CountUp value={value} />
      </span>
      <span className="text-muted-foreground mt-1 block text-sm">{hint}</span>
      {children}
    </>
  )
  const className =
    'bg-card flex flex-col rounded-xl border p-5 text-left shadow-xs transition-[border-color,box-shadow]'
  if (!onClick) return <div className={className}>{body}</div>
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${label} : ${value}. ${t.dashboard.kpi.show}`}
      className={cn(
        className,
        'hover:border-primary/40 focus-visible:ring-ring cursor-pointer hover:shadow-md focus-visible:ring-2 focus-visible:outline-none',
      )}
    >
      {body}
    </button>
  )
}

// Counts up from 0 on first show, then follows changes.
function CountUp({ value }: { value: number }) {
  const reduceMotion = useReducedMotion()
  const [shown, setShown] = useState(reduceMotion ? value : 0)
  useEffect(() => {
    if (reduceMotion) {
      setShown(value)
      return
    }
    const controls = animate(0, value, {
      duration: 0.8,
      ease: 'easeOut',
      onUpdate: (latest) => setShown(Math.round(latest)),
    })
    return () => controls.stop()
  }, [value, reduceMotion])
  return <>{shown}</>
}
