import { describe, expect, it } from 'vitest'
import {
  createOrganizationInputSchema,
  updateOrganizationInputSchema,
} from './organization.js'

const valid = {
  name: '  Rénovations Tremblay ',
  hours: [
    { dayOfWeek: 1, opensAt: '08:00', closesAt: '17:00' },
    { dayOfWeek: 6, opensAt: '09:00', closesAt: '12:00' },
  ],
}

describe('organization contracts', () => {
  it('accepts valid input and trims the name', () => {
    const result = createOrganizationInputSchema.parse(valid)
    expect(result.name).toBe('Rénovations Tremblay')
  })

  it('accepts no business hours (all days closed)', () => {
    expect(
      createOrganizationInputSchema.safeParse({ name: 'A', hours: [] }).success,
    ).toBe(true)
  })

  it.each([
    ['empty name', { ...valid, name: '   ' }],
    [
      'closing before opening',
      {
        ...valid,
        hours: [{ dayOfWeek: 1, opensAt: '17:00', closesAt: '08:00' }],
      },
    ],
    [
      'same open and close',
      {
        ...valid,
        hours: [{ dayOfWeek: 1, opensAt: '08:00', closesAt: '08:00' }],
      },
    ],
    ['duplicate day', { ...valid, hours: [valid.hours[0], valid.hours[0]] }],
    [
      'day out of range',
      {
        ...valid,
        hours: [{ dayOfWeek: 8, opensAt: '08:00', closesAt: '17:00' }],
      },
    ],
    [
      'bad time',
      { ...valid, hours: [{ dayOfWeek: 1, opensAt: '8h', closesAt: '17:00' }] },
    ],
  ])('rejects %s', (_label, input) => {
    expect(createOrganizationInputSchema.safeParse(input).success).toBe(false)
  })

  it('update needs at least one field', () => {
    expect(updateOrganizationInputSchema.safeParse({}).success).toBe(false)
    expect(updateOrganizationInputSchema.safeParse({ name: 'B' }).success).toBe(
      true,
    )
  })
})
