import { useId, useRef, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import type { LeadDraft } from 'backend/src/contracts/lead'
import {
  CalendarClock,
  Keyboard,
  LoaderCircle,
  MapPin,
  Mic,
  Phone,
  Square,
  User,
  Wrench,
} from 'lucide-react'
import { FormAlert } from '#/components/form/form-alert'
import { Button } from '#/components/ui/button'
import { Label } from '#/components/ui/label'
import { Textarea } from '#/components/ui/textarea'
import { useDictation } from '#/hooks/use-dictation'
import { draftFromText, leadDetails } from '#/lib/add-lead'
import type { LeadDetail } from '#/lib/add-lead'
import { ApiError, draftLead } from '#/lib/api'
import { LEAD_DRAFT_TEXT_MAX } from '#/lib/forms/lead'
import { t } from '#/lib/i18n'
import { cn } from '#/lib/utils'

const DETAIL_ICONS: Record<LeadDetail, typeof Phone> = {
  phone: Phone,
  name: User,
  area: MapPin,
  job: Wrench,
  callback: CalendarClock,
}

type Props = {
  // Something would be lost by closing now.
  onStarted: () => void
  onDraft: (draft: LeadDraft) => void
}

// One button: he talks, stops, and the AI reads it. No form here.
export function VoiceCapture({ onStarted, onDraft }: Props) {
  const [text, setText] = useState('')
  const [typing, setTyping] = useState(false)
  const [nothingHeard, setNothingHeard] = useState(false)
  // The last words can arrive after he stops, so the text is read at the end.
  const heard = useRef('')
  const finishing = useRef(false)
  const draft = useMutation({ mutationFn: draftLead, onSuccess: onDraft })

  function update(value: string) {
    heard.current = value.slice(0, LEAD_DRAFT_TEXT_MAX)
    setText(heard.current)
    if (heard.current) onStarted()
  }

  function read() {
    const said = heard.current.trim()
    if (said) draft.mutate({ text: said })
    else setNothingHeard(true)
  }

  const dictation = useDictation(update, () => {
    // The browser also stops by itself after a silence: he can go on.
    if (finishing.current) read()
    finishing.current = false
  })

  function toggle() {
    if (dictation.listening) {
      finishing.current = true
      dictation.stop()
      return
    }
    setNothingHeard(false)
    draft.reset()
    dictation.start(heard.current)
  }

  if (draft.isPending) {
    return (
      <div
        role="status"
        className="flex min-h-80 flex-col items-center justify-center gap-4 pb-6 text-center"
      >
        <LoaderCircle
          className="text-primary-text size-10 animate-spin"
          aria-hidden="true"
        />
        <p className="font-semibold">{t.leadForm.reading}</p>
        <p className="text-muted-foreground line-clamp-3 max-w-sm text-sm">
          « {text} »
        </p>
      </div>
    )
  }

  const canTalk = dictation.supported && !typing && dictation.error === null
  const error = draft.isError
    ? draft.error instanceof ApiError && draft.error.status === 429
      ? t.leadForm.draftTooMany
      : t.leadForm.draftError
    : dictation.error === 'blocked'
      ? t.leadForm.micBlocked
      : dictation.error
        ? t.leadForm.micError
        : null

  return (
    <div className="flex flex-col gap-6 pb-6">
      <Reminder />
      {error && <FormAlert>{error}</FormAlert>}
      {canTalk ? (
        <div className="flex flex-col items-center gap-4">
          <Transcript
            text={text}
            listening={dictation.listening}
            nothingHeard={nothingHeard}
          />
          <MicButton listening={dictation.listening} onClick={toggle} />
          <p role="status" className="text-sm font-semibold">
            {dictation.listening
              ? t.leadForm.micListening
              : text
                ? t.leadForm.micContinue
                : t.leadForm.micStart}
          </p>
          {!dictation.listening && (
            <div className="flex flex-wrap justify-center gap-2">
              {text && (
                <Button type="button" variant="strong" onClick={read}>
                  {draft.isError ? t.leadForm.retry : t.leadForm.done}
                </Button>
              )}
              <Button
                type="button"
                variant="ghost"
                className="text-muted-foreground"
                onClick={() => setTyping(true)}
              >
                <Keyboard aria-hidden="true" />
                {t.leadForm.typeInstead}
              </Button>
            </div>
          )}
        </div>
      ) : (
        <TypedRequest
          text={text}
          hint={dictation.supported ? undefined : t.leadForm.dictationNoMic}
          onChange={update}
          onDone={read}
        />
      )}
      {draft.isError && (
        <Button
          type="button"
          variant="outline"
          className="self-center"
          onClick={() => onDraft(draftFromText(heard.current))}
        >
          {t.leadForm.fillByHand}
        </Button>
      )}
    </div>
  )
}

function Reminder() {
  return (
    <ul
      aria-label={t.leadForm.reminder}
      className="grid grid-cols-2 gap-2 sm:grid-cols-5"
    >
      {leadDetails.map((detail) => {
        const Icon = DETAIL_ICONS[detail]
        return (
          <li
            key={detail}
            className="bg-muted flex items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm font-medium last:col-span-2 sm:flex-col sm:gap-1.5 sm:px-1 sm:py-3 sm:text-center sm:text-xs sm:last:col-span-1"
          >
            <Icon
              className="text-muted-foreground size-4 shrink-0"
              aria-hidden="true"
            />
            {t.leadForm.details[detail]}
          </li>
        )
      })}
    </ul>
  )
}

function Transcript({
  text,
  listening,
  nothingHeard,
}: {
  text: string
  listening: boolean
  nothingHeard: boolean
}) {
  return (
    <div className="flex min-h-24 w-full items-center justify-center text-center">
      {text ? (
        <p className="max-h-40 overflow-y-auto text-lg leading-snug text-balance">
          {text}
        </p>
      ) : (
        <p className="text-muted-foreground max-w-sm text-sm text-balance">
          {nothingHeard && !listening
            ? t.leadForm.nothingHeard
            : t.leadForm.example}
        </p>
      )}
    </div>
  )
}

function MicButton({
  listening,
  onClick,
}: {
  listening: boolean
  onClick: () => void
}) {
  return (
    <span className="relative flex size-20">
      {listening && (
        <span
          aria-hidden="true"
          className="bg-primary/40 absolute inset-0 animate-ping rounded-full motion-reduce:hidden"
        />
      )}
      <Button
        type="button"
        autoFocus
        onClick={onClick}
        aria-label={listening ? t.leadForm.micStop : t.leadForm.micStart}
        className={cn(
          'relative size-20 rounded-full shadow-md',
          listening && 'ring-primary/25 ring-8',
        )}
      >
        {listening ? (
          <Square className="size-7 fill-current" aria-hidden="true" />
        ) : (
          <Mic className="size-8" aria-hidden="true" />
        )}
      </Button>
    </span>
  )
}

// No microphone, or he prefers to type: same reading by the AI.
function TypedRequest({
  text,
  hint,
  onChange,
  onDone,
}: {
  text: string
  hint: string | undefined
  onChange: (value: string) => void
  onDone: () => void
}) {
  const id = useId()
  return (
    <div className="flex flex-col gap-3">
      <Label htmlFor={id}>{t.leadForm.dictationLabel}</Label>
      {hint && <p className="text-muted-foreground text-sm">{hint}</p>}
      <Textarea
        id={id}
        rows={4}
        maxLength={LEAD_DRAFT_TEXT_MAX}
        placeholder={t.leadForm.dictationPlaceholder}
        value={text}
        onChange={(event) => onChange(event.target.value)}
      />
      <Button
        type="button"
        size="lg"
        className="w-full"
        disabled={!text.trim()}
        onClick={onDone}
      >
        {t.leadForm.done}
      </Button>
    </div>
  )
}
