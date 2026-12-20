import { keepPreviousData, useInfiniteQuery } from '@tanstack/react-query'
import type { LeadStatus } from 'backend/src/contracts/lead'
import { FormAlert } from '#/components/form/form-alert'
import { Button } from '#/components/ui/button'
import { t } from '#/lib/i18n'
import { LEADS_REFETCH_MS, leadListQuery } from '#/lib/queries'
import { LeadCard } from './lead-card'

type Props = {
  status: LeadStatus | undefined
  // Already trimmed and at least 2 characters (or undefined).
  q: string | undefined
}

export function LeadList({ status, q }: Props) {
  const list = useInfiniteQuery({
    ...leadListQuery({ status, q }),
    refetchInterval: LEADS_REFETCH_MS,
    // Keep the current cards while a new filter or search loads (no flash).
    placeholderData: keepPreviousData,
  })

  if (list.isPending) return <p className="text-sm">{t.common.loading}</p>
  if (list.isError) {
    return (
      <div className="flex flex-col gap-3">
        <FormAlert>{t.leads.loadError}</FormAlert>
        <Button
          variant="outline"
          className="self-start"
          onClick={() => void list.refetch()}
        >
          {t.leads.retry}
        </Button>
      </div>
    )
  }

  const leads = list.data.pages.flatMap((page) => page.leads)
  if (leads.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        {q
          ? t.leads.emptySearch(q)
          : status
            ? t.leads.emptyStatus
            : t.leads.emptyAll}
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-3">
        {leads.map((lead) => (
          <li key={lead.id}>
            <LeadCard lead={lead} />
          </li>
        ))}
      </ul>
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
