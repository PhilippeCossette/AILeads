import { Check } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { t } from '#/lib/i18n'
import type { OnboardingStep } from '#/lib/onboarding'
import { STEPPER_STEPS } from '#/lib/onboarding'
import { cn } from '#/lib/utils'

// Business → Number → Activation, with a bar that fills as he goes.
export function Stepper({ current }: { current: OnboardingStep }) {
  const reduceMotion = useReducedMotion()
  const index = STEPPER_STEPS.findIndex((step) => step === current)
  if (index === -1) return null
  const total = STEPPER_STEPS.length

  return (
    <div className="flex w-full flex-col gap-3">
      <div
        role="progressbar"
        aria-label={t.onboarding.stepOf(index + 1, total)}
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={index + 1}
        className="bg-muted h-1.5 w-full overflow-hidden rounded-full"
      >
        <motion.div
          className="bg-foreground h-full rounded-full"
          initial={false}
          animate={{ width: `${((index + 1) / total) * 100}%` }}
          transition={
            reduceMotion ? { duration: 0 } : { duration: 0.35, ease: 'easeOut' }
          }
        />
      </div>
      <ol className="flex items-center justify-between gap-2 text-xs sm:justify-start sm:gap-6">
        {STEPPER_STEPS.map((step, i) => {
          const done = i < index
          const active = i === index
          return (
            <li
              key={step}
              aria-current={active ? 'step' : undefined}
              className={cn(
                'flex items-center gap-2 font-medium',
                active ? 'text-foreground' : 'text-muted-foreground',
              )}
            >
              <span
                className={cn(
                  'flex size-5 items-center justify-center rounded-full text-[0.65rem] font-bold',
                  done && 'bg-foreground text-background',
                  active && 'bg-warning/25 text-foreground ring-warning ring-1',
                  !done && !active && 'bg-muted',
                )}
              >
                {done ? <Check className="size-3" strokeWidth={3} /> : i + 1}
              </span>
              {t.onboarding.steps[step]}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
