import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import type { PhoneSetup } from 'backend/src/contracts/organization'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { FormAlert } from '#/components/form/form-alert'
import { PhoneChoiceIllustration } from '#/components/illustrations'
import { StepActions, StepLayout } from '#/components/onboarding/step-layout'
import { PhoneSetupChoice } from '#/components/phone/phone-setup-choice'
import { Button } from '#/components/ui/button'
import { Skeleton } from '#/components/ui/skeleton'
import { updateOrganization } from '#/lib/api'
import { t } from '#/lib/i18n'
import { organizationQuery } from '#/lib/queries'

export const Route = createFileRoute('/_authed/onboarding/phone')({
  component: PhoneStep,
})

function PhoneStep() {
  const org = useQuery(organizationQuery)

  return (
    <StepLayout
      wide
      title={t.onboarding.phone.title}
      subtitle={t.onboarding.phone.subtitle}
      illustration={PhoneChoiceIllustration}
    >
      {org.isPending ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      ) : org.isError ? (
        <FormAlert>{t.common.serverError}</FormAlert>
      ) : (
        <PhoneChoiceForm initial={org.data.phoneSetup} />
      )}
    </StepLayout>
  )
}

function PhoneChoiceForm({ initial }: { initial: PhoneSetup | null }) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [choice, setChoice] = useState<PhoneSetup | null>(initial)
  const save = useMutation({
    mutationFn: (phoneSetup: PhoneSetup) => updateOrganization({ phoneSetup }),
    onSuccess: async (updated) => {
      queryClient.setQueryData(organizationQuery.queryKey, updated)
      await navigate({ to: '/onboarding/connect' })
    },
  })

  return (
    <form
      className="flex flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault()
        if (choice) save.mutate(choice)
      }}
    >
      <PhoneSetupChoice
        value={choice}
        onChange={setChoice}
        disabled={save.isPending}
      />
      {save.isError && <FormAlert>{t.phoneSetup.error}</FormAlert>}
      <StepActions>
        <Button asChild variant="ghost" size="lg" className="h-11 gap-2">
          <Link
            to="/onboarding/business"
            className="text-foreground no-underline"
          >
            <ArrowLeft className="size-4" />
            {t.onboarding.back}
          </Link>
        </Button>
        <Button
          type="submit"
          size="lg"
          className="h-11 w-full gap-2 sm:w-auto"
          disabled={!choice || save.isPending}
        >
          {save.isPending ? t.common.saving : t.onboarding.continue}
          <ArrowRight className="size-4" />
        </Button>
      </StepActions>
    </form>
  )
}
