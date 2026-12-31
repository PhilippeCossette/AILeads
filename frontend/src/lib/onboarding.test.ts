import type { MeResponse } from 'backend/src/contracts/me'
import { describe, expect, it } from 'vitest'
import { firstName, resumeStep, stepFromPath, stepIndex } from './onboarding'

const me: MeResponse = {
  id: 'u1',
  email: 'jean@example.com',
  name: 'Jean Tremblay',
  emailVerified: true,
  organization: null,
}
const withOrg: MeResponse = {
  ...me,
  organization: {
    id: 'org_1',
    name: 'R',
    role: 'owner',
    onboardingCompleted: false,
  },
}

describe('onboarding', () => {
  it('resumes at welcome before the business exists', () => {
    expect(resumeStep(me, null)).toBe('welcome')
  })

  it('resumes at the phone choice once the business exists', () => {
    expect(resumeStep(withOrg, null)).toBe('phone')
    expect(resumeStep(withOrg, { phoneSetup: null })).toBe('phone')
  })

  it('resumes at connect once the phone setup is chosen', () => {
    expect(resumeStep(withOrg, { phoneSetup: 'forward' })).toBe('connect')
  })

  it('reads the step from the path', () => {
    expect(stepFromPath('/onboarding/phone')).toBe('phone')
    expect(stepFromPath('/onboarding/connect/')).toBe('connect')
    expect(stepFromPath('/onboarding')).toBeNull()
  })

  it('orders the steps', () => {
    expect(stepIndex('welcome')).toBeLessThan(stepIndex('business'))
    expect(stepIndex('connect')).toBeLessThan(stepIndex('done'))
  })

  it('takes the first name', () => {
    expect(firstName('  Jean  Tremblay ')).toBe('Jean')
    expect(firstName('Marie')).toBe('Marie')
  })
})
