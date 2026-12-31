// The browser's own speech recognition (Chrome, Edge, Safari). Not in
// TypeScript's DOM types, and still prefixed in most browsers.
export type SpeechRecognizer = {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult:
    | ((event: {
        results: ArrayLike<ArrayLike<{ transcript: string }>>
      }) => void)
    | null
  onerror: ((event: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}
type RecognizerConstructor = new () => SpeechRecognizer

// Null when the browser can't do it: the microphone button is then hidden.
export function speechRecognizer(scope: object): RecognizerConstructor | null {
  const { SpeechRecognition, webkitSpeechRecognition } = scope as {
    SpeechRecognition?: RecognizerConstructor
    webkitSpeechRecognition?: RecognizerConstructor
  }
  return SpeechRecognition ?? webkitSpeechRecognition ?? null
}

// What was in the box, then everything heard since the microphone started.
export function appendSpoken(
  before: string,
  results: ArrayLike<ArrayLike<{ transcript: string }>>,
): string {
  const spoken = Array.from(results, (result) => result[0].transcript.trim())
  return [before.trim(), ...spoken].filter(Boolean).join(' ')
}
