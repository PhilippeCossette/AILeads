import type { ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import { ArrowLeft, Check, Lock } from 'lucide-react'
import { FormAlert } from '#/components/form/form-alert'
import { ConnectIllustration } from '#/components/illustrations'
import { StepActions, StepLayout } from '#/components/onboarding/step-layout'
import { AlertPhoneForm } from '#/components/phone/alert-phone-form'
import { BusinessNumberTips } from '#/components/phone/business-number-tips'
import { ForwardingInstructions } from '#/components/phone/forwarding-instructions'
import { ProvisionNumberForm } from '#/components/phone/provision-number-form'
import { Button } from '#/components/ui/button'
import { Skeleton } from '#/components/ui/skeleton'
import { completeOnboarding } from '#/lib/api'
import { t } from '#/lib/i18n'
import { formatPhoneNumber } from '#/lib/phone'
import { meQuery, organizationQuery, phoneNumberQuery } from '#/lib/queries'
import { cn } from '#/lib/utils'

export const Route = createFileRoute('/_authed/onboarding/connect')({
  component: ConnectStep,
})

const c = t.onboarding.connect

function ConnectStep() {
  const org = useQuery(organizationQuery)
  const phone = useQuery(phoneNumberQuery)

  return (
    <StepLayout
      title={c.title}
      subtitle={c.subtitle}
      illustration={ConnectIllustration}
    >
      {org.isPending || phone.isPending ? (
        <div className="flex flex-col gap-3">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      ) : org.isError || phone.isError ? (
        <FormAlert>{t.phone.loadError}</FormAlert>
      ) : (
        <ConnectSteps
          mode={org.data.phoneSetup ?? 'forward'}
          number={phone.data.phoneNumber?.e164 ?? null}
          alertPhone={phone.data.alertPhone}
        />
      )}
    </StepLayout>
  )
}

function ConnectSteps({
  mode,
  number,
  alertPhone,
}: {
  mode: 'forward' | 'business_number'
  number: string | null
  alertPhone: { e164: string; verified: boolean } | null
}) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const verified = Boolean(alertPhone?.verified)
  const ready = number !== null && verified
  const finish = useMutation({
    mutationFn: completeOnboarding,
    onSuccess: async (updated) => {
      queryClient.setQueryData(organizationQuery.queryKey, updated)
      await queryClient.refetchQueries({ queryKey: meQuery.queryKey })
      await navigate({ to: '/onboarding/done' })
    },
  })

  return (
    <div className="flex flex-col gap-6">
      <ol className="flex flex-col gap-3">
        <SetupItem n={1} title={c.numberStep} done={number !== null}>
          {number ? (
            <p className="text-xl font-bold tracking-tight tabular-nums">
              {formatPhoneNumber(number)}
            </p>
          ) : (
            <>
              <p className="text-muted-foreground text-sm">
                {c.numberStepHint}
              </p>
              <ProvisionNumberForm />
            </>
          )}
        </SetupItem>

        <SetupItem n={2} title={c.alertStep} done={verified} locked={!number}>
          <p className="text-muted-foreground text-sm">{c.alertStepHint}</p>
          <AlertPhoneForm alertPhone={alertPhone} />
        </SetupItem>

        <SetupItem
          n={3}
          title={mode === 'forward' ? c.forwardStep : c.businessStep}
          locked={!number}
        >
          {number &&
            (mode === 'forward' ? (
              <ForwardingInstructions e164={number} />
            ) : (
              <BusinessNumberTips e164={number} />
            ))}
        </SetupItem>
      </ol>

      {finish.isError && <FormAlert>{t.onboarding.error}</FormAlert>}

      <StepActions>
        <Button asChild variant="ghost" size="lg" className="h-11 gap-2">
          <Link to="/onboarding/phone" className="text-foreground no-underline">
            <ArrowLeft className="size-4" />
            {t.onboarding.back}
          </Link>
        </Button>
        <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center">
          {!ready && (
            <Button
              variant="link"
              className="text-muted-foreground"
              disabled={finish.isPending}
              onClick={() => finish.mutate()}
            >
              {c.later}
            </Button>
          )}
          <Button
            size="lg"
            className="h-11 w-full sm:w-auto"
            disabled={!ready || finish.isPending}
            onClick={() => finish.mutate()}
          >
            {finish.isPending ? c.finishing : c.finish}
          </Button>
        </div>
      </StepActions>
      {!ready && (
        <p className="text-muted-foreground -mt-3 text-center text-xs sm:text-right">
          {c.laterHint}
        </p>
      )}
    </div>
  )
}

// One numbered card. Locked items wait for the number to exist.
function SetupItem({
  n,
  title,
  done = false,
  locked = false,
  children,
}: {
  n: number
  title: string
  done?: boolean
  locked?: boolean
  children: ReactNode
}) {
  return (
    <li
      className={cn(
        'bg-card flex flex-col gap-4 rounded-xl border p-5 shadow-xs',
        done && 'border-success/40',
        locked && 'opacity-60',
      )}
    >
      <div className="flex items-center gap-3">
        <span
          className={cn(
            'flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-bold',
            done
              ? 'bg-success text-success-foreground'
              : 'bg-accent text-accent-foreground',
          )}
        >
          {done ? <Check className="size-4" strokeWidth={3} /> : n}
        </span>
        <h2 className="flex-1 font-semibold">{title}</h2>
        {done && (
          <span className="text-success text-xs font-semibold">{c.done}</span>
        )}
        {locked && (
          <Lock className="text-muted-foreground size-4" aria-hidden="true" />
        )}
      </div>
      {!locked && children}
    </li>
  )
}
