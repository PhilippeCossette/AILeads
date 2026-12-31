import { useEffect, useRef, useState } from 'react'
import { appendSpoken, speechRecognizer } from '#/lib/speech'
import type { SpeechRecognizer } from '#/lib/speech'

export type DictationError = 'blocked' | 'failed'

// Microphone → text in Quebec French, done by the browser. The app never
// receives the audio.
export function useDictation(
  onText: (text: string) => void,
  onEnd: () => void,
) {
  const [Recognizer] = useState(() => speechRecognizer(window))
  const [listening, setListening] = useState(false)
  const [error, setError] = useState<DictationError | null>(null)
  const active = useRef<SpeechRecognizer | null>(null)

  useEffect(() => () => active.current?.abort(), [])

  function start(before: string) {
    if (!Recognizer || active.current) return
    const recognizer = new Recognizer()
    recognizer.lang = 'fr-CA'
    recognizer.continuous = true
    recognizer.interimResults = true
    recognizer.onresult = (event) => onText(appendSpoken(before, event.results))
    recognizer.onerror = (event) => {
      // Silence or our own stop: nothing to report.
      if (event.error === 'no-speech' || event.error === 'aborted') return
      setError(
        event.error === 'not-allowed' || event.error === 'service-not-allowed'
          ? 'blocked'
          : 'failed',
      )
    }
    recognizer.onend = () => {
      active.current = null
      setListening(false)
      onEnd()
    }
    active.current = recognizer
    setError(null)
    setListening(true)
    recognizer.start()
  }

  return {
    supported: Recognizer !== null,
    listening,
    error,
    start,
    stop: () => active.current?.stop(),
  }
}
