import type { MeResponse } from 'backend/src/contracts/me'
import type { OrganizationResponse } from 'backend/src/contracts/organization'

// The wizard's pages, in order. The three middle ones show the stepper.
export const ONBOARDING_STEPS = [
  'welcome',
  'business',
  'phone',
  'connect',
  'done',
] as const
export type OnboardingStep = (typeof ONBOARDING_STEPS)[number]

export const STEPPER_STEPS = ['business', 'phone', 'connect'] as const

export function stepIndex(step: OnboardingStep): number {
  return ONBOARDING_STEPS.indexOf(step)
}

// "/onboarding/phone" → "phone". Anything else → null.
export function stepFromPath(pathname: string): OnboardingStep | null {
  const last = pathname.replace(/\/+$/, '').split('/').pop()
  return ONBOARDING_STEPS.find((step) => step === last) ?? null
}

// Where to resume, from what the server already has. The progress is the
// data itself, so a refresh or a new device lands on the right step.
export function resumeStep(
  me: MeResponse,
  org: Pick<OrganizationResponse, 'phoneSetup'> | null,
): OnboardingStep {
  if (!me.organization) return 'welcome'
  if (!org?.phoneSetup) return 'phone'
  return 'connect'
}

// "Jean Tremblay" → "Jean".
export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? fullName
}
