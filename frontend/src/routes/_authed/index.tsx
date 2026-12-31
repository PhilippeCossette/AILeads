import { useEffect, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'
import type { LeadSummaryResponse } from 'backend/src/contracts/lead'
import { ArrowRight, Sparkles } from 'lucide-react'
import { KpiCards } from '#/components/dashboard/kpi-cards'
import { FormAlert } from '#/components/form/form-alert'
import { LeadList } from '#/components/leads/lead-list'
import { LeadSearch } from '#/components/leads/lead-search'
import { LeadViewToggle } from '#/components/leads/lead-view-toggle'
import { StatusFilter } from '#/components/leads/status-filter'
import { Button } from '#/components/ui/button'
import { Skeleton } from '#/components/ui/skeleton'
import { useDebouncedValue } from '#/hooks/use-debounced-value'
import { useLeadView } from '#/hooks/use-lead-view'
import { t } from '#/lib/i18n'
import { parseDashboardSearch, searchParam } from '#/lib/leads'
import { firstName } from '#/lib/onboarding'
import {
  LEADS_REFETCH_MS,
  leadSummaryQuery,
  meQuery,
  organizationQuery,
  phoneNumberQuery,
  servicesQuery,
} from '#/lib/queries'

const SEARCH_DEBOUNCE_MS = 300

// ?status=&q= keep the filter when going to a lead and back.
export const Route = createFileRoute('/_authed/')({
  validateSearch: parseDashboardSearch,
  head: () => ({
    meta: [{ title: `${t.dashboard.title} · ${t.common.appName}` }],
  }),
  component: Dashboard,
})

function Dashboard() {
  const me = useQuery(meQuery)
  const org = useQuery(organizationQuery)
  const navigate = Route.useNavigate()
  const summary = useQuery({
    ...leadSummaryQuery,
    refetchInterval: LEADS_REFETCH_MS,
  })

  if (me.isPending) return <Skeleton className="h-10 w-64" />
  if (me.isError) return <FormAlert>{t.common.serverError}</FormAlert>

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          {t.dashboard.hello(firstName(me.data.name))}
        </h1>
        <p className="text-muted-foreground">{t.dashboard.subtitle}</p>
      </div>
      <SetupBanner />
      <KpiCards
        summary={summary.data}
        plan={org.data?.plan ?? null}
        onFilter={(status) =>
          void navigate({ search: (prev) => ({ ...prev, status }) })
        }
      />
      <Leads byStatus={summary.data?.byStatus} />
    </div>
  )
}

function Leads({
  byStatus,
}: {
  byStatus: LeadSummaryResponse['byStatus'] | undefined
}) {
  const search = Route.useSearch()
  const navigate = Route.useNavigate()
  const [view, setView] = useLeadView()

  // The box updates at once; the URL (and the request) once typing stops.
  // Only typing moves the URL, so a reset can't be undone by a late value.
  const [searchText, setSearchText] = useState(search.q ?? '')
  const debouncedText = useDebouncedValue(searchText, SEARCH_DEBOUNCE_MS)
  const applied = useRef(debouncedText)
  useEffect(() => {
    if (debouncedText === applied.current) return
    applied.current = debouncedText
    const q = debouncedText.trim() || undefined
    void navigate({ search: (prev) => ({ ...prev, q }), replace: true })
  }, [debouncedText, navigate])

  const reset = () => {
    setSearchText('')
    void navigate({ search: {} })
  }

  return (
    <section className="flex flex-col gap-4" aria-labelledby="leads-title">
      <h2 id="leads-title" className="text-xl font-semibold tracking-tight">
        {t.leads.title}
      </h2>
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <StatusFilter
          value={search.status}
          counts={byStatus}
          onChange={(status) =>
            void navigate({ search: (prev) => ({ ...prev, status }) })
          }
        />
        <div className="flex min-w-0 items-center gap-2">
          <LeadSearch value={searchText} onChange={setSearchText} />
          <LeadViewToggle value={view} onChange={setView} />
        </div>
      </div>
      <LeadList
        status={search.status}
        q={searchParam(search.q)}
        view={view}
        onReset={reset}
      />
    </section>
  )
}

// Shown until the number is bought and the alert cell is verified (he may
// have finished the wizard with "later"), then until the assistant knows
// what he does.
function SetupBanner() {
  const settings = useQuery(phoneNumberQuery)
  const org = useQuery(organizationQuery)
  const services = useQuery(servicesQuery)
  if (!settings.data) return null

  const phoneMessage = !settings.data.phoneNumber
    ? t.dashboard.setupNoNumber
    : !settings.data.alertPhone?.verified
      ? t.dashboard.setupNoAlertPhone
      : null
  const noProfile =
    org.data !== undefined &&
    services.data !== undefined &&
    !org.data.trade &&
    services.data.services.length === 0
  const step = phoneMessage
    ? { message: phoneMessage, to: '/phone', cta: t.dashboard.setupCta }
    : noProfile
      ? {
          message: t.dashboard.setupNoProfile,
          to: '/business',
          cta: t.dashboard.setupProfileCta,
        }
      : null
  if (!step) return null

  return (
    <div className="border-warning/50 bg-warning/10 flex flex-col gap-4 rounded-xl border p-5 sm:flex-row sm:items-center">
      <span className="bg-warning text-warning-foreground flex size-10 shrink-0 items-center justify-center rounded-xl">
        <Sparkles className="size-5" aria-hidden="true" />
      </span>
      <div className="flex flex-1 flex-col gap-0.5">
        <span className="font-semibold">{t.dashboard.setupTitle}</span>
        <span className="text-muted-foreground text-sm">{step.message}</span>
      </div>
      <Button
        asChild
        variant="strong"
        className="gap-2 self-start sm:self-center"
      >
        <Link to={step.to} className="text-primary-foreground no-underline">
          {step.cta}
          <ArrowRight className="size-4" />
        </Link>
      </Button>
    </div>
  )
}
