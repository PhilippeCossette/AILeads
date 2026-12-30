import { describe, expect, it } from 'vitest'
import { isOptOutMessage } from './opt-out.js'

describe('isOptOutMessage', () => {
  it.each(['ARRÊT', 'arrêt', 'Arret.', ' STOP ', 'stop!', 'Désabonner'])(
    'accepts « %s »',
    (body) => {
      expect(isOptOutMessage(body)).toBe(true)
    },
  )

  it.each(["arrêtez de m'appeler svp", 'stop the leak', 'ok', ''])(
    'rejects « %s »',
    (body) => {
      expect(isOptOutMessage(body)).toBe(false)
    },
  )
})
