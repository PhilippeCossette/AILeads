import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { FormAlert } from '#/components/form/form-alert'
import { BusinessIllustration } from '#/components/illustrations'
import { StepLayout } from '#/components/onboarding/step-layout'
import { OrganizationForm } from '#/components/organization/organization-form'
import { Button } from '#/components/ui/button'
import { Skeleton } from '#/components/ui/skeleton'
import { createOrganization, updateOrganization } from '#/lib/api'
import { browserTimezone } from '#/lib/forms/business'
import { t } from '#/lib/i18n'
import { meQuery, organizationQuery } from '#/lib/queries'

export const Route = createFileRoute('/_authed/onboarding/business')({
  component: BusinessStep,
})

function BusinessStep() {
  const { me } = Route.useRouteContext()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const hasOrg = Boolean(me.organization)
  // Coming back to this step: edit what was saved instead of creating again.
  const org = useQuery({ ...organizationQuery, enabled: hasOrg })

  return (
    <StepLayout
      title={t.onboarding.business.title}
      subtitle={t.onboarding.business.subtitle}
      illustration={BusinessIllustration}
    >
      {hasOrg && org.isPending ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : hasOrg && org.isError ? (
        <FormAlert>{t.common.serverError}</FormAlert>
      ) : (
        <OrganizationForm
          key={org.data?.id ?? 'new'}
          initial={org.data ?? null}
          submitLabel={t.onboarding.continue}
          askTrade
          secondaryAction={
            <Button asChild variant="ghost" size="lg" className="h-11 gap-2">
              <Link
                to="/onboarding/welcome"
                className="text-foreground no-underline"
              >
                <ArrowLeft className="size-4" />
                {t.onboarding.back}
              </Link>
            </Button>
          }
          onSubmit={async (input) => {
            const saved = hasOrg
              ? await updateOrganization(input)
              : // Dates are in his zone: start from the browser's.
                await createOrganization({
                  ...input,
                  timezone: browserTimezone(),
                })
            queryClient.setQueryData(organizationQuery.queryKey, saved)
            // The guard reads `me`: refresh it before moving on.
            await queryClient.refetchQueries({ queryKey: meQuery.queryKey })
            await navigate({ to: '/onboarding/phone' })
          }}
        />
      )}
    </StepLayout>
  )
}
