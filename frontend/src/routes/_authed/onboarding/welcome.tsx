import { Link, createFileRoute } from '@tanstack/react-router'
import {
  ArrowRight,
  Clock,
  MessageSquareText,
  PhoneMissed,
  Smartphone,
} from 'lucide-react'
import { WelcomeIllustration } from '#/components/illustrations'
import { StepLayout } from '#/components/onboarding/step-layout'
import { Button } from '#/components/ui/button'
import { t } from '#/lib/i18n'
import { firstName } from '#/lib/onboarding'

export const Route = createFileRoute('/_authed/onboarding/welcome')({
  component: WelcomeStep,
})

const ICONS = [PhoneMissed, MessageSquareText, Smartphone]

function WelcomeStep() {
  const { me } = Route.useRouteContext()
  const w = t.onboarding.welcome

  return (
    <StepLayout
      kicker={w.kicker}
      title={w.title(firstName(me.name))}
      subtitle={w.lead}
      illustration={WelcomeIllustration}
    >
      <ul className="flex flex-col gap-4">
        {w.points.map((point, i) => {
          const Icon = ICONS[i] ?? MessageSquareText
          return (
            <li key={point.title} className="flex gap-4">
              <span className="bg-accent text-accent-foreground flex size-10 shrink-0 items-center justify-center rounded-xl">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <div className="flex flex-col gap-0.5">
                <span className="font-semibold">{point.title}</span>
                <span className="text-muted-foreground text-sm">
                  {point.body}
                </span>
              </div>
            </li>
          )
        })}
      </ul>
      <div className="flex flex-col gap-3 border-t pt-6 sm:flex-row sm:items-center">
        <Button asChild size="lg" className="h-11 w-full gap-2 sm:w-auto">
          <Link
            to="/onboarding/business"
            className="text-primary-foreground no-underline"
          >
            {w.cta}
            <ArrowRight className="size-4" />
          </Link>
        </Button>
        <span className="text-muted-foreground flex items-center justify-center gap-1.5 text-sm">
          <Clock className="size-4" aria-hidden="true" />
          {w.duration}
        </span>
      </div>
    </StepLayout>
  )
}
