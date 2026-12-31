import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'
import type { LeadStatus } from 'backend/src/contracts/lead'
import { Link } from '@tanstack/react-router'
import { Inbox, Plus, SearchX } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { FormAlert } from '#/components/form/form-alert'
import { EmptyLeadsIllustration } from '#/components/illustrations'
import { Button } from '#/components/ui/button'
import { Skeleton } from '#/components/ui/skeleton'
import type { LeadView } from '#/hooks/use-lead-view'
import { t } from '#/lib/i18n'
import { LEADS_REFETCH_MS, leadListQuery } from '#/lib/queries'
import { cn } from '#/lib/utils'
import { LeadCard } from './lead-card'
import { LeadTable } from './lead-table'

type Props = {
  status: LeadStatus | undefined
  // Already trimmed and at least 2 characters (or undefined).
  q: string | undefined
  view: LeadView
  onReset: () => void
}

export function LeadList({ status, q, view, onReset }: Props) {
  const reduceMotion = useReducedMotion()
  const list = useInfiniteQuery({
    ...leadListQuery({ status, q }),
    refetchInterval: LEADS_REFETCH_MS,
    // Keep the current rows while a new filter or search loads (no flash).
    placeholderData: keepPreviousData,
  })

  if (list.isPending) return <ListSkeleton />
  if (list.isError) {
    return (
      <div className="flex flex-col items-start gap-3 rounded-xl border p-6">
        <FormAlert>{t.leads.loadError}</FormAlert>
        <Button variant="outline" onClick={() => void list.refetch()}>
          {t.leads.retry}
        </Button>
      </div>
    )
  }

  const leads = list.data.pages.flatMap((page) => page.leads)
  if (leads.length === 0) {
    return q || status ? (
      <EmptyFiltered q={q} onReset={onReset} />
    ) : (
      <EmptyAll />
    )
  }

  // Phones always get cards; the toggle only shows from md up.
  const cards = (
    <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      <AnimatePresence initial={false}>
        {leads.map((lead) => (
          <motion.li
            key={lead.id}
            layout={!reduceMotion}
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
          >
            <LeadCard lead={lead} />
          </motion.li>
        ))}
      </AnimatePresence>
    </ul>
  )

  return (
    <div
      className={cn(
        'flex flex-col gap-4 transition-opacity',
        list.isPlaceholderData && 'opacity-60',
      )}
    >
      {view === 'table' ? (
        <>
          <div className="hidden md:block">
            <LeadTable leads={leads} />
          </div>
          <div className="md:hidden">{cards}</div>
        </>
      ) : (
        cards
      )}
      {list.hasNextPage && (
        <Button
          variant="outline"
          className="self-center"
          disabled={list.isFetchingNextPage}
          onClick={() => void list.fetchNextPage()}
        >
          {list.isFetchingNextPage ? t.leads.loadingMore : t.leads.loadMore}
        </Button>
      )}
    </div>
  )
}

function ListSkeleton() {
  return (
    <div className="bg-card flex flex-col gap-1 rounded-xl border p-2">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="flex items-center gap-3 p-3">
          <Skeleton className="size-9 rounded-full" />
          <div className="flex flex-1 flex-col gap-2">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-64 max-w-full" />
          </div>
          <Skeleton className="hidden h-7 w-24 rounded-full sm:block" />
        </div>
      ))}
    </div>
  )
}

// No lead at all yet: open layout, no box, with a way to add one by hand.
function EmptyAll() {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
      <EmptyLeadsIllustration className="mb-2 h-36 w-auto" />
      <h3 className="text-lg font-semibold tracking-tight">
        {t.leads.emptyAllTitle}
      </h3>
      <p className="text-muted-foreground max-w-md text-sm text-balance">
        {t.leads.emptyAll}
      </p>
      <Button asChild variant="outline" className="mt-2 gap-2">
        <Link to="/leads/new" className="text-foreground no-underline">
          <Plus className="size-4" aria-hidden="true" />
          {t.leadForm.add}
        </Link>
      </Button>
    </div>
  )
}

// A search or a status with nothing in it.
function EmptyFiltered({
  q,
  onReset,
}: {
  q: string | undefined
  onReset: () => void
}) {
  const Icon = q ? SearchX : Inbox
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-14 text-center">
      <span className="bg-muted text-muted-foreground mb-2 flex size-12 items-center justify-center rounded-full">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <p className="font-medium">
        {q ? t.leads.emptySearch(q) : t.leads.emptyStatus}
      </p>
      <Button variant="link" onClick={onReset} className="text-link h-auto p-0">
        {t.leads.resetFilters}
      </Button>
    </div>
  )
}
