import { describe, expect, it } from 'vitest'
import { appendSpoken, speechRecognizer } from './speech'

describe('speech', () => {
  it('no recognizer when the browser has none (the microphone is hidden)', () => {
    expect(speechRecognizer({})).toBeNull()
  })
  it('finds the standard and the prefixed one', () => {
    class Recognizer {}
    expect(speechRecognizer({ SpeechRecognition: Recognizer })).toBe(Recognizer)
    expect(speechRecognizer({ webkitSpeechRecognition: Recognizer })).toBe(
      Recognizer,
    )
  })
  it('adds what is heard after what is already written', () => {
    const results = [[{ transcript: 'à Laval' }], [{ transcript: ' fuite ' }]]
    expect(appendSpoken('Marie ', results)).toBe('Marie à Laval fuite')
    expect(appendSpoken('', results)).toBe('à Laval fuite')
  })
})
