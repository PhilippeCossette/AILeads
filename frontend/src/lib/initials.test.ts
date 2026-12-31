import { expect, it } from 'vitest'
import { initials } from './initials'

it('takes the first letter of the first and last names', () => {
  expect(initials('Jean-Marc de la Tremblay')).toBe('JT')
  expect(initials(' élise ')).toBe('É')
  expect(initials('')).toBe('')
})
