import { useId, useState } from 'react'
import type { ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { UseQueryResult } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import type { BusinessProfileDraft } from 'backend/src/contracts/business'
import type { OrganizationResponse } from 'backend/src/contracts/organization'
import {
  Bot,
  Clock,
  MapPin,
  MessageCircleQuestion,
  Siren,
  Store,
  Wrench,
} from 'lucide-react'
import { toast } from 'sonner'
import { AssistantPreview } from '#/components/business/assistant-preview'
import { FaqsForm } from '#/components/business/faqs-form'
import { PrefillDialog } from '#/components/business/prefill-dialog'
import { ProfileForm } from '#/components/business/profile-form'
import { ServiceArea } from '#/components/business/service-area'
import { ServicesForm } from '#/components/business/services-form'
import { SuggestionActions } from '#/components/business/suggestion'
import { SuggestionsBanner } from '#/components/business/suggestions-banner'
import { FormAlert } from '#/components/form/form-alert'
import { OrganizationForm } from '#/components/organization/organization-form'
import { PageHeader } from '#/components/page-header'
import { PageSection } from '#/components/page-section'
import { Label } from '#/components/ui/label'
import { Skeleton } from '#/components/ui/skeleton'
import { Switch } from '#/components/ui/switch'
import { updateOrganization } from '#/lib/api'
import { countSuggestions } from '#/lib/forms/suggestions'
import { t } from '#/lib/i18n'
import {
  faqsQuery,
  meQuery,
  organizationQuery,
  servicesQuery,
} from '#/lib/queries'

// What the assistant knows about the business. It answers callers only
// with what is here.
export const Route = createFileRoute('/_authed/business')({
  head: () => ({
    meta: [{ title: `${t.business.title} · ${t.common.appName}` }],
  }),
  component: BusinessPage,
})

function BusinessPage() {
  const org = useQuery(organizationQuery)
  const services = useQuery(servicesQuery)
  const faqs = useQuery(faqsQuery)
  // What the AI read on his website: suggestions in each section, until he
  // accepts or removes them. Nothing is saved without him.
  const [draft, setDraft] = useState<BusinessProfileDraft | null>(null)
  const [sources, setSources] = useState<string[] | null>(null)
  const canEdit = Boolean(org.data && org.data.role !== 'member')

  function receive(next: BusinessProfileDraft) {
    if (!org.data) return
    const count = countSuggestions(next, {
      org: org.data,
      services: services.data?.services ?? [],
      faqs: faqs.data?.faqs ?? [],
    })
    if (count === 0) {
      toast.info(t.business.prefillNothing)
      return
    }
    toast.success(t.business.prefillDone(count))
    setDraft(next)
    setSources(next.sources)
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <PageHeader
          title={t.business.title}
          description={t.business.subtitle}
        />
        {canEdit && org.data && (
          <PrefillDialog website={org.data.website} onDraft={receive} />
        )}
      </div>

      {sources && (
        <SuggestionsBanner sources={sources} onClose={() => setSources(null)} />
      )}

      <PageSection
        title={t.business.profile}
        icon={Store}
        description={t.business.profileDescription}
      >
        <Loaded query={org}>
          {(data) => <ProfileForm key={data.id} org={data} draft={draft} />}
        </Loaded>
      </PageSection>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <PageSection
          title={t.business.area}
          icon={MapPin}
          description={t.business.areaDescription}
        >
          <Loaded query={org}>
            {(data) => <ServiceArea org={data} draft={draft} />}
          </Loaded>
        </PageSection>

        <PageSection
          title={t.business.emergencies}
          icon={Siren}
          description={t.business.emergenciesDescription}
        >
          <Loaded query={org}>
            {(data) => <EmergenciesSwitch org={data} draft={draft} />}
          </Loaded>
        </PageSection>
      </div>

      <PageSection
        title={t.business.services}
        icon={Wrench}
        description={t.business.servicesDescription}
      >
        <Loaded query={services}>
          {(data) => <ServicesForm services={data.services} draft={draft} />}
        </Loaded>
      </PageSection>

      <PageSection
        title={t.business.faqs}
        icon={MessageCircleQuestion}
        description={t.business.faqsDescription}
      >
        <Loaded query={faqs}>
          {(data) => <FaqsForm faqs={data.faqs} draft={draft} />}
        </Loaded>
      </PageSection>

      {org.data && org.data.role !== 'member' && (
        <PageSection
          title={t.business.preview}
          icon={Bot}
          description={t.business.previewDescription}
        >
          <AssistantPreview />
        </PageSection>
      )}

      <PageSection title={t.business.hours} icon={Clock}>
        <Loaded query={org}>
          {(data) => <HoursForm key={data.id} org={data} draft={draft} />}
        </Loaded>
      </PageSection>
    </div>
  )
}

// Loading and error states, then the section's content.
function Loaded<T>({
  query,
  children,
}: {
  query: UseQueryResult<T>
  children: (data: T) => ReactNode
}) {
  if (query.isPending) return <SectionSkeleton />
  if (query.isError) return <FormAlert>{t.business.loadError}</FormAlert>
  return children(query.data)
}

function EmergenciesSwitch({
  org,
  draft,
}: {
  org: OrganizationResponse
  draft: BusinessProfileDraft | null
}) {
  const id = useId()
  const queryClient = useQueryClient()
  // His site says he takes emergencies: suggested, never switched on alone.
  const [suggested, setSuggested] = useState(false)
  const [seenDraft, setSeenDraft] = useState(draft)
  if (draft !== seenDraft) {
    setSeenDraft(draft)
    setSuggested(draft?.acceptsEmergencies === true && !org.acceptsEmergencies)
  }
  const mutation = useMutation({
    mutationFn: (acceptsEmergencies: boolean) =>
      updateOrganization({ acceptsEmergencies }),
    onSuccess: (updated) => {
      queryClient.setQueryData(organizationQuery.queryKey, updated)
      toast.success(t.common.saved)
    },
    onError: () => toast.error(t.business.saveError),
  })

  const checked = mutation.isPending
    ? mutation.variables
    : org.acceptsEmergencies
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <Switch
          id={id}
          checked={checked}
          disabled={mutation.isPending}
          onCheckedChange={(next) => {
            setSuggested(false)
            mutation.mutate(next)
          }}
        />
        <Label htmlFor={id}>{t.business.emergenciesLabel}</Label>
      </div>
      {suggested && !checked && (
        <div className="border-primary/40 flex flex-col gap-2 rounded-lg border border-dashed p-3">
          <p className="text-sm">{t.business.suggestedEmergencies}</p>
          <SuggestionActions
            onAccept={() => {
              setSuggested(false)
              mutation.mutate(true)
            }}
            onRemove={() => setSuggested(false)}
          />
        </div>
      )}
    </div>
  )
}

// Name and opening hours (moved here from Settings).
function HoursForm({
  org,
  draft,
}: {
  org: OrganizationResponse
  draft: BusinessProfileDraft | null
}) {
  const queryClient = useQueryClient()
  return (
    <OrganizationForm
      initial={org}
      draftHours={draft?.hours ?? null}
      submitLabel={t.common.save}
      onSubmit={async (input) => {
        const updated = await updateOrganization(input)
        queryClient.setQueryData(organizationQuery.queryKey, updated)
        await queryClient.invalidateQueries({ queryKey: meQuery.queryKey })
        toast.success(t.common.saved)
      }}
    />
  )
}

function SectionSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true">
      <span className="sr-only">{t.common.loading}</span>
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-9 w-full" />
    </div>
  )
}
