import { useQuery } from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowRight, Info, Lightbulb } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { DoneIllustration } from '#/components/illustrations'
import { Button } from '#/components/ui/button'
import { t } from '#/lib/i18n'
import { phoneNumberQuery } from '#/lib/queries'

export const Route = createFileRoute('/_authed/onboarding/done')({
  component: DoneStep,
})

function DoneStep() {
  const d = t.onboarding.done
  const reduceMotion = useReducedMotion()
  const phone = useQuery(phoneNumberQuery)
  const incomplete =
    phone.data !== undefined &&
    (!phone.data.phoneNumber || !phone.data.alertPhone?.verified)

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-8 text-center">
      <DoneIllustration className="h-40 w-auto sm:h-48" />
      <div className="flex flex-col gap-3">
        <h1 className="text-3xl font-bold tracking-tight">{d.title}</h1>
        <p className="text-muted-foreground text-base">{d.subtitle}</p>
      </div>

      <ol className="flex w-full flex-col gap-3 text-left">
        {d.next.map((line, i) => (
          <motion.li
            key={line}
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 + i * 0.08, duration: 0.25 }}
            className="bg-card flex items-center gap-4 rounded-xl border p-4 shadow-xs"
          >
            <span className="bg-accent text-accent-foreground flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-bold">
              {i + 1}
            </span>
            <span className="text-sm">{line}</span>
          </motion.li>
        ))}
      </ol>

      {incomplete ? (
        <p className="bg-warning-soft flex w-full gap-2 rounded-lg p-3 text-left text-sm text-amber-900 dark:text-amber-100">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          {d.incomplete}
        </p>
      ) : (
        <p className="text-muted-foreground flex items-center gap-2 text-sm">
          <Lightbulb
            className="text-primary size-4 shrink-0"
            aria-hidden="true"
          />
          {d.testTip}
        </p>
      )}

      <Button asChild size="lg" className="h-11 w-full gap-2 sm:w-auto">
        <Link to="/" className="text-primary-foreground no-underline">
          {d.cta}
          <ArrowRight className="size-4" />
        </Link>
      </Button>
    </div>
  )
}
