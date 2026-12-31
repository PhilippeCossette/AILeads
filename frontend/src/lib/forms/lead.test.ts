import { describe, expect, it } from 'vitest'
import {
  applyDraft,
  leadFormSchema,
  toLeadChanges,
  toLeadFormValues,
  toLeadInput,
} from './lead'

const lead = {
  callerPhone: '+15145551234',
  callerName: 'Marie',
  address: null,
  jobDescription: null,
  callbackTime: null,
  urgent: false,
}
const empty = toLeadFormValues(null)

describe('lead form', () => {
  it('only the phone number is required', () => {
    const missing = leadFormSchema.safeParse(empty)
    expect(missing.error?.issues.map((issue) => issue.path[0])).toEqual([
      'callerPhone',
    ])
    expect(
      leadFormSchema.safeParse({ ...empty, callerPhone: '514 555-1234' })
        .success,
    ).toBe(true)
    expect(
      leadFormSchema.safeParse({ ...empty, callerPhone: '555-1234' }).success,
    ).toBe(false)
  })

  it('sends empty fields as null', () => {
    expect(
      toLeadInput({ ...empty, callerPhone: ' 514 555-1234 ', address: ' ' }),
    ).toEqual({
      ...lead,
      callerPhone: '514 555-1234',
      callerName: null,
    })
  })

  it('does not send a phone number that did not change', () => {
    const values = toLeadFormValues(lead)
    expect(toLeadChanges(values, lead)).not.toHaveProperty('callerPhone')
    expect(
      toLeadChanges({ ...values, callerPhone: '450 555-0000' }, lead),
    ).toMatchObject({ callerPhone: '450 555-0000', callerName: 'Marie' })
  })

  it('a draft fills what it heard and keeps the rest', () => {
    const values = { ...empty, callerName: 'Marie', address: 'Laval' }
    expect(
      applyDraft(values, {
        ...lead,
        callerName: null,
        address: 'Brossard',
        toCheck: [],
      }),
    ).toEqual({
      ...empty,
      callerPhone: '(514) 555-1234',
      callerName: 'Marie',
      address: 'Brossard',
    })
  })
})
