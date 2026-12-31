import { describe, expect, it } from 'vitest'
import {
  changePasswordSchema,
  loginSchema,
  resetPasswordSchema,
  signupSchema,
} from './auth'
import {
  organizationFormSchema,
  toDayRows,
  toOrganizationInput,
} from './organization'

function firstMessage(result: {
  success: boolean
  error?: { issues: { message: string }[] }
}) {
  return result.error?.issues[0]?.message
}

describe('auth form schemas', () => {
  it('signup: French messages for invalid input', () => {
    const result = signupSchema.safeParse({
      name: '',
      email: 'x',
      password: 'court',
    })
    const messages = result.error?.issues.map((i) => i.message)
    expect(messages).toEqual(
      expect.arrayContaining([
        'Ce champ est obligatoire.',
        'Adresse courriel invalide.',
        'Au moins 8 caractères.',
      ]),
    )
  })

  it('login accepts a valid email/password', () => {
    expect(
      loginSchema.safeParse({ email: ' jean@example.com ', password: 'x' })
        .success,
    ).toBe(true)
  })

  it('password confirmation must match', () => {
    const result = resetPasswordSchema.safeParse({
      newPassword: 'motdepasse1',
      confirmPassword: 'motdepasse2',
    })
    expect(firstMessage(result)).toBe('Les mots de passe ne correspondent pas.')
    expect(result.error?.issues[0]?.path).toEqual(['confirmPassword'])
  })

  it('change password needs the current password', () => {
    expect(
      changePasswordSchema.safeParse({
        currentPassword: '',
        newPassword: 'motdepasse1',
        confirmPassword: 'motdepasse1',
      }).success,
    ).toBe(false)
  })
})

describe('organization form', () => {
  it('defaults to Mon–Fri 8:00–17:00 for a new business', () => {
    const rows = toDayRows(null)
    expect(rows).toHaveLength(7)
    expect(rows.filter((r) => r.open).map((r) => r.dayOfWeek)).toEqual([
      1, 2, 3, 4, 5,
    ])
  })

  it('round-trips contract hours (missing day = closed)', () => {
    const hours = [{ dayOfWeek: 2, opensAt: '07:30', closesAt: '16:00' }]
    const rows = toDayRows(hours)
    expect(rows[1]).toEqual({
      dayOfWeek: 2,
      open: true,
      opensAt: '07:30',
      closesAt: '16:00',
    })
    expect(rows[0]?.open).toBe(false)
    expect(toOrganizationInput({ name: ' Réno ', trade: '', days: rows })).toEqual({
      name: 'Réno',
      hours,
    })
  })

  it('rejects closing before opening on an open day, ignores closed days', () => {
    const days = toDayRows(null)
    days[0] = { ...days[0], opensAt: '17:00', closesAt: '08:00' }
    days[6] = { ...days[6], open: false, opensAt: 'nope', closesAt: '' }
    const result = organizationFormSchema.safeParse({ name: 'Réno', trade: '', days })
    expect(result.error?.issues).toHaveLength(1)
    expect(result.error?.issues[0]).toMatchObject({
      path: ['days', 0, 'closesAt'],
      message: 'L’heure de fermeture doit être après l’ouverture.',
    })
  })
})
