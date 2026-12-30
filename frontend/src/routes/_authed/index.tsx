import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'
import { FormAlert } from '#/components/form/form-alert'
import { LeadList } from '#/components/leads/lead-list'
import { LeadSearch } from '#/components/leads/lead-search'
import { StatusFilter } from '#/components/leads/status-filter'
import { PageSection } from '#/components/page-section'
import { Button } from '#/components/ui/button'
import { useDebouncedValue } from '#/hooks/use-debounced-value'
import { t } from '#/lib/i18n'
import { parseDashboardSearch, searchParam } from '#/lib/leads'
import {
  LEADS_REFETCH_MS,
  leadSummaryQuery,
  meQuery,
  phoneNumberQuery,
} from '#/lib/queries'

const SEARCH_DEBOUNCE_MS = 300

// ?status=&q= keep the filter when going to a lead and back.
export const Route = createFileRoute('/_authed/')({
  validateSearch: parseDashboardSearch,
  component: Dashboard,
})

function Dashboard() {
  const me = useQuery(meQuery)

  if (me.isPending) return <p className="text-sm">{t.common.loading}</p>
  if (me.isError) return <FormAlert>{t.common.serverError}</FormAlert>

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold">
          {t.dashboard.hello(me.data.name)}
        </h1>
        {me.data.organization && (
          <p className="text-muted-foreground">
            {t.dashboard.business(me.data.organization.name)}
          </p>
        )}
      </div>
      <SetupCard />
      <Leads />
    </div>
  )
}

function Leads() {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const summary = useQuery({
    ...leadSummaryQuery,
    refetchInterval: LEADS_REFETCH_MS,
  })

  // The box updates at once; the URL (and the request) once typing stops.
  const [searchText, setSearchText] = useState(search.q ?? '')
  const debouncedText = useDebouncedValue(searchText, SEARCH_DEBOUNCE_MS)
  useEffect(() => {
    const q = debouncedText.trim() || undefined
    if (q === search.q) return
    void navigate({ search: (prev) => ({ ...prev, q }), replace: true })
  }, [debouncedText, search.q, navigate])

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-semibold">{t.leads.title}</h2>
        {summary.data && (
          <p className="text-muted-foreground text-sm">
            {t.leads.monthCount(summary.data.monthCount)}
          </p>
        )}
      </div>
      <LeadSearch value={searchText} onChange={setSearchText} />
      <StatusFilter
        value={search.status}
        counts={summary.data?.byStatus}
        onChange={(status) =>
          void navigate({ search: (prev) => ({ ...prev, status }) })
        }
      />
      <LeadList status={search.status} q={searchParam(search.q)} />
    </section>
  )
}

// Shown until the number is bought and the alert cell is verified.
function SetupCard() {
  const settings = useQuery(phoneNumberQuery)
  if (!settings.data) return null // loading/error: the /phone page handles it

  const message = !settings.data.phoneNumber
    ? t.dashboard.setupNoNumber
    : !settings.data.alertPhone?.verified
      ? t.dashboard.setupNoAlertPhone
      : null
  if (!message) return null

  return (
    <PageSection title={t.dashboard.setupTitle} description={message}>
      <Button asChild className="self-start">
        <Link to="/phone">{t.dashboard.setupCta}</Link>
      </Button>
    </PageSection>
  )
}
