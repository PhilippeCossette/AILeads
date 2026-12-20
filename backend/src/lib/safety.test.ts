import { describe, expect, it } from 'vitest'
import { mentionsDanger } from './safety.js'

describe('mentionsDanger', () => {
  it.each([
    'Il y a une odeur de GAZ dans la cuisine',
    'des etincelles sortent de la prise',
    'Des Étincelles!',
    'la maison est en feu',
    'beaucoup de fumée au sous-sol',
    'mon fils est blessé',
    'I smell gas',
    'there are sparks in the panel',
  ])('flags « %s »', (text) => {
    expect(mentionsDanger(text)).toBe(true)
  })

  it.each([
    'une feuille est coincée dans la gouttière',
    'il faut tondre le gazon',
    'installer un chauffe-eau au gaz',
    'mon robinet coule',
    'fireplace mantel to install',
  ])('does not flag « %s »', (text) => {
    expect(mentionsDanger(text)).toBe(false)
  })
})
