import { describe, expect, it } from 'vitest'
import {
  alertPhoneFormSchema,
  verifyCodeFormSchema,
  voicemailGreetingFormSchema,
} from './phone'

describe('alertPhoneFormSchema', () => {
  it.each(['514 555-1234', '(514) 555-1234', '+1 514-555-1234'])(
    'accepts %s',
    (phone) => {
      expect(alertPhoneFormSchema.safeParse({ phone }).success).toBe(true)
    },
  )

  it.each(['', '555-1234', 'abc'])('rejects %s', (phone) => {
    expect(alertPhoneFormSchema.safeParse({ phone }).success).toBe(false)
  })
})

describe('verifyCodeFormSchema', () => {
  it('needs exactly 6 digits', () => {
    expect(verifyCodeFormSchema.safeParse({ code: '123456' }).success).toBe(
      true,
    )
    expect(verifyCodeFormSchema.safeParse({ code: '12345' }).success).toBe(
      false,
    )
    expect(verifyCodeFormSchema.safeParse({ code: '12a456' }).success).toBe(
      false,
    )
  })
})

describe('voicemailGreetingFormSchema', () => {
  it('rejects empty and over 500 characters', () => {
    expect(
      voicemailGreetingFormSchema.safeParse({ greeting: 'Bonjour' }).success,
    ).toBe(true)
    expect(
      voicemailGreetingFormSchema.safeParse({ greeting: '   ' }).success,
    ).toBe(false)
    expect(
      voicemailGreetingFormSchema.safeParse({ greeting: 'a'.repeat(501) })
        .success,
    ).toBe(false)
  })
})
