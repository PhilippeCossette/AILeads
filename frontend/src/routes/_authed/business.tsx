import { useId } from 'react'
import type { ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { UseQueryResult } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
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
import { ProfileForm } from '#/components/business/profile-form'
import { ServiceArea } from '#/components/business/service-area'
import { ServicesForm } from '#/components/business/services-form'
import { FormAlert } from '#/components/form/form-alert'
import { OrganizationForm } from '#/components/organization/organization-form'
import { PageHeader } from '#/components/page-header'
import { PageSection } from '#/components/page-section'
import { Label } from '#/components/ui/label'
import { Skeleton } from '#/components/ui/skeleton'
import { Switch } from '#/components/ui/switch'
import { updateOrganization } from '#/lib/api'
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

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t.business.title} description={t.business.subtitle} />

      <PageSection
        title={t.business.profile}
        icon={Store}
        description={t.business.profileDescription}
      >
        <Loaded query={org}>
          {(data) => <ProfileForm key={data.id} org={data} />}
        </Loaded>
      </PageSection>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <PageSection
          title={t.business.area}
          icon={MapPin}
          description={t.business.areaDescription}
        >
          <Loaded query={org}>{(data) => <ServiceArea org={data} />}</Loaded>
        </PageSection>

        <PageSection
          title={t.business.emergencies}
          icon={Siren}
          description={t.business.emergenciesDescription}
        >
          <Loaded query={org}>
            {(data) => <EmergenciesSwitch org={data} />}
          </Loaded>
        </PageSection>
      </div>

      <PageSection
        title={t.business.services}
        icon={Wrench}
        description={t.business.servicesDescription}
      >
        <Loaded query={services}>
          {(data) => <ServicesForm services={data.services} />}
        </Loaded>
      </PageSection>

      <PageSection
        title={t.business.faqs}
        icon={MessageCircleQuestion}
        description={t.business.faqsDescription}
      >
        <Loaded query={faqs}>{(data) => <FaqsForm faqs={data.faqs} />}</Loaded>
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
          {(data) => <HoursForm key={data.id} org={data} />}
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

function EmergenciesSwitch({ org }: { org: OrganizationResponse }) {
  const id = useId()
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: (acceptsEmergencies: boolean) =>
      updateOrganization({ acceptsEmergencies }),
    onSuccess: (updated) => {
      queryClient.setQueryData(organizationQuery.queryKey, updated)
      toast.success(t.common.saved)
    },
    onError: () => toast.error(t.business.saveError),
  })

  return (
    <div className="flex items-center gap-3">
      <Switch
        id={id}
        checked={
          mutation.isPending ? mutation.variables : org.acceptsEmergencies
        }
        disabled={mutation.isPending}
        onCheckedChange={(checked) => mutation.mutate(checked)}
      />
      <Label htmlFor={id}>{t.business.emergenciesLabel}</Label>
    </div>
  )
}

// Name and opening hours (moved here from Settings).
function HoursForm({ org }: { org: OrganizationResponse }) {
  const queryClient = useQueryClient()
  return (
    <OrganizationForm
      initial={org}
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
