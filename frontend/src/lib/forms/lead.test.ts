import { describe, expect, it } from 'vitest'
import {
  applyDraft,
  leadFormSchema,
  localDay,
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
  callbackFrom: null,
  callbackUntil: null,
  urgency: null,
  serviceId: null,
}
const draft = {
  callerPhone: null,
  callerName: null,
  address: null,
  jobDescription: null,
  callbackTime: null,
  callbackFrom: null,
  callbackUntil: null,
  urgency: null,
  toCheck: [],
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
    ).toEqual({ ...lead, callerPhone: '514 555-1234', callerName: null })
  })

  it('a date and a time of day become a window; the note is dropped', () => {
    expect(
      toLeadInput({
        ...empty,
        callerPhone: '514 555-1234',
        callbackDate: '2027-01-04',
        callbackPeriod: 'morning',
        callbackNote: 'demain',
        urgency: 'today',
      }),
    ).toMatchObject({
      callbackFrom: '2027-01-04T08:00',
      callbackUntil: '2027-01-04T12:00',
      callbackTime: null,
      urgency: 'today',
    })
    expect(
      toLeadInput({
        ...empty,
        callbackDate: '2027-01-04',
        callbackPeriod: 'day',
      }),
    ).toMatchObject({
      callbackFrom: '2027-01-04T00:00',
      callbackUntil: '2027-01-04T23:59',
    })
  })

  it('today and tomorrow are local days, across a year end', () => {
    const now = new Date(2026, 11, 31, 23, 30)
    expect(localDay(0, now)).toBe('2026-12-31')
    expect(localDay(1, now)).toBe('2027-01-01')
  })

  it('without a date, the note is sent', () => {
    expect(
      toLeadInput({ ...empty, callbackNote: ' n’importe quand ' }),
    ).toMatchObject({
      callbackFrom: null,
      callbackUntil: null,
      callbackTime: 'n’importe quand',
    })
  })

  it('reads a saved window back, and keeps one that is no period', () => {
    const evening = toLeadFormValues({
      ...lead,
      callbackFrom: '2027-01-04T17:00',
      callbackUntil: '2027-01-04T21:00',
      callbackTime: 'lundi 4 janvier, entre 17 h et 21 h',
    })
    expect(evening).toMatchObject({
      callbackDate: '2027-01-04',
      callbackPeriod: 'evening',
      callbackNote: '',
    })

    const after = toLeadFormValues({
      ...lead,
      callbackFrom: '2027-01-04T17:00',
      callbackUntil: '2027-01-04T23:59',
    })
    expect(after.callbackPeriod).toBe('custom')
    expect(toLeadInput(after)).toMatchObject({
      callbackFrom: '2027-01-04T17:00',
      callbackUntil: '2027-01-04T23:59',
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
    const values = {
      ...empty,
      callerName: 'Marie',
      address: 'Laval',
      callbackNote: 'le soir',
    }
    expect(
      applyDraft(values, {
        ...draft,
        callerPhone: '+15145551234',
        address: 'Brossard',
        urgency: 'flexible',
      }),
    ).toEqual({
      ...values,
      callerPhone: '(514) 555-1234',
      address: 'Brossard',
      urgency: 'flexible',
    })
  })

  it('a draft window replaces the note', () => {
    expect(
      applyDraft(
        { ...empty, callbackNote: 'le soir' },
        {
          ...draft,
          callbackFrom: '2027-01-05T12:00',
          callbackUntil: '2027-01-05T17:00',
          callbackTime: 'mardi 5 janvier, entre 12 h et 17 h',
        },
      ),
    ).toMatchObject({
      callbackDate: '2027-01-05',
      callbackPeriod: 'afternoon',
      callbackNote: '',
    })
  })
})
