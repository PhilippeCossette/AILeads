import { createFileRoute, redirect } from '@tanstack/react-router'
import { resumeStep } from '#/lib/onboarding'
import { organizationQuery } from '#/lib/queries'

// /onboarding → the step to resume, worked out from the saved data.
export const Route = createFileRoute('/_authed/onboarding/')({
  beforeLoad: async ({ context }) => {
    const org = context.me.organization
      ? await context.queryClient.ensureQueryData(organizationQuery)
      : null
    throw redirect({ to: `/onboarding/${resumeStep(context.me, org)}` })
  },
})
