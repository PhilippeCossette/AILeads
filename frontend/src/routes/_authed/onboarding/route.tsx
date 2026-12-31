import { useEffect, useRef } from 'react'
import {
  Outlet,
  createFileRoute,
  redirect,
  useLocation,
} from '@tanstack/react-router'
import { motion, useReducedMotion } from 'motion/react'
import { BrandLogo } from '#/components/brand-logo'
import { Stepper } from '#/components/onboarding/stepper'
import { t } from '#/lib/i18n'
import { stepFromPath, stepIndex } from '#/lib/onboarding'

// The setup wizard, outside the app shell. Finished → dashboard (the Done
// page stays reachable right after). No business yet → only the first steps.
export const Route = createFileRoute('/_authed/onboarding')({
  beforeLoad: ({ context, location }) => {
    const step = stepFromPath(location.pathname)
    const org = context.me.organization
    if (org?.onboardingCompleted && step !== 'done') throw redirect({ to: '/' })
    if (!org && step !== null && step !== 'welcome' && step !== 'business') {
      throw redirect({ to: '/onboarding/welcome' })
    }
  },
  head: () => ({
    meta: [{ title: `${t.onboarding.title} · ${t.common.appName}` }],
  }),
  component: OnboardingShell,
})

function OnboardingShell() {
  const { pathname } = useLocation()
  const step = stepFromPath(pathname)
  const reduceMotion = useReducedMotion()

  // Forward slides in from the right, back from the left.
  const index = step ? stepIndex(step) : 0
  const previous = useRef(index)
  const direction = index >= previous.current ? 1 : -1
  useEffect(() => {
    previous.current = index
  }, [index])

  return (
    <div className="relative min-h-svh overflow-x-clip">
      {/* Soft brand glow behind the page, purely decorative. */}
      <div
        aria-hidden="true"
        className="from-accent pointer-events-none absolute inset-x-0 top-0 -z-10 h-96 bg-gradient-to-b to-transparent"
      />
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-5 py-6 sm:px-8 sm:py-10">
        <header className="flex flex-col gap-6">
          <BrandLogo />
          {/* Keeps the stepper's height on the steps without one, so the
              illustration stays at the same place. */}
          <div className="sm:min-h-9.5 max-sm:empty:hidden">
            {step && <Stepper current={step} />}
          </div>
        </header>
        <main>
          <motion.div
            key={step ?? 'index'}
            initial={
              reduceMotion ? { opacity: 0 } : { opacity: 0, x: 16 * direction }
            }
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  )
}
