import { useQueryClient } from '@tanstack/react-query'
import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { OrganizationForm } from '#/components/organization/organization-form'
import { createOrganization } from '#/lib/api'
import { t } from '#/lib/i18n'
import { meQuery, organizationQuery } from '#/lib/queries'

// Step 2 of sign-up: create the business.
export const Route = createFileRoute('/_authed/onboarding')({
  beforeLoad: ({ context }) => {
    if (context.me.organization) throw redirect({ to: '/' })
  },
  head: () => ({
    meta: [{ title: `${t.onboarding.title} · ${t.common.appName}` }],
  }),
  component: OnboardingPage,
})

function OnboardingPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">{t.onboarding.title}</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          {t.onboarding.subtitle}
        </p>
      </div>
      <OrganizationForm
        initial={null}
        submitLabel={t.onboarding.submit}
        onSubmit={async (input) => {
          const org = await createOrganization(input)
          queryClient.setQueryData(organizationQuery.queryKey, org)
          await queryClient.invalidateQueries({ queryKey: meQuery.queryKey })
          await navigate({ to: '/' })
        }}
      />
    </div>
  )
}
