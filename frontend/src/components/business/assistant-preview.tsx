import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import type {
  AssistantPreviewInput,
  AssistantPreviewResponse,
} from 'backend/src/contracts/assistant'
import { Bot, RotateCcw, Send, User } from 'lucide-react'
import { FormAlert } from '#/components/form/form-alert'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { Skeleton } from '#/components/ui/skeleton'
import { ApiError, previewAssistant } from '#/lib/api'
import { t } from '#/lib/i18n'
import { assistantFirstMessageQuery } from '#/lib/queries'
import { cn } from '#/lib/utils'

type Message = AssistantPreviewInput['messages'][number]

// Same limits as backend/src/contracts/assistant.ts.
const MESSAGES_MAX = 12
const TEXT_MAX = 500

// The owner plays a client; the assistant answers with the saved profile.
// Nothing is texted or saved.
export function AssistantPreview() {
  const inputId = useId()
  const [messages, setMessages] = useState<Message[]>([])
  const [draft, setDraft] = useState('')
  const [result, setResult] = useState<AssistantPreviewResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const thread = useRef<HTMLOListElement>(null)
  const first = useQuery(assistantFirstMessageQuery)

  const send = useMutation({
    mutationFn: previewAssistant,
    onSuccess: (response, input) => {
      setMessages([
        ...input.messages,
        { direction: 'outbound', body: response.reply },
      ])
      setResult(response)
    },
    onError: (err, input) => {
      // Give the text back so he can send it again.
      setMessages(input.messages.slice(0, -1))
      setDraft(input.messages.at(-1)?.body ?? '')
      setError(
        err instanceof ApiError && err.status === 429
          ? t.business.previewTooMany
          : t.business.previewError,
      )
    },
  })

  // Keep the newest text in view, inside the thread only.
  useEffect(() => {
    const list = thread.current
    if (list) list.scrollTop = list.scrollHeight
  }, [messages, send.isPending])

  const full = messages.length + 1 > MESSAGES_MAX
  const ended = Boolean(result?.closing) || full

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const body = draft.trim()
    if (!body || send.isPending || ended) return
    const next: Message[] = [...messages, { direction: 'inbound', body }]
    setError(null)
    setDraft('')
    setMessages(next)
    send.mutate({ messages: next })
  }

  function restart() {
    setMessages([])
    setResult(null)
    setError(null)
    setDraft('')
  }

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
      <div className="bg-muted/40 flex flex-col overflow-hidden rounded-2xl border">
        <ol
          ref={thread}
          aria-live="polite"
          className="flex h-96 flex-col gap-3 overflow-y-auto p-4"
        >
          {first.isPending ? (
            <Skeleton className="h-20 w-3/4 rounded-2xl" />
          ) : first.isError ? (
            <li>
              <FormAlert>{t.business.loadError}</FormAlert>
            </li>
          ) : (
            <Bubble direction="outbound" body={first.data.firstMessage} />
          )}
          {messages.map((message, index) => (
            <Bubble key={index} {...message} />
          ))}
          {send.isPending && (
            <li className="text-muted-foreground flex items-center gap-2 text-sm">
              <Bot className="size-4" aria-hidden="true" />
              {t.business.previewThinking}
            </li>
          )}
        </ol>
        <form
          onSubmit={submit}
          className="bg-card flex items-end gap-2 border-t p-3"
        >
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <Label htmlFor={inputId} className="sr-only">
              {t.business.previewClient}
            </Label>
            <Input
              id={inputId}
              value={draft}
              maxLength={TEXT_MAX}
              disabled={ended}
              autoComplete="off"
              placeholder={t.business.previewPlaceholder}
              onChange={(event) => setDraft(event.target.value)}
            />
          </div>
          <Button
            type="submit"
            variant="strong"
            size="icon"
            aria-label={t.business.previewSend}
            disabled={!draft.trim() || send.isPending || ended}
          >
            <Send className="size-4" />
          </Button>
        </form>
      </div>

      <div className="flex flex-col gap-4">
        <Understood result={result} />
        {error && <FormAlert>{error}</FormAlert>}
        {ended && (
          <p className="text-muted-foreground text-sm">
            {result?.closing ? t.business.previewDone : t.business.previewMax}
          </p>
        )}
        <p className="text-muted-foreground text-sm">
          {t.business.previewSaveFirst}
        </p>
        {messages.length > 0 && (
          <Button
            type="button"
            variant="outline"
            className="gap-2 self-start"
            disabled={send.isPending}
            onClick={restart}
          >
            <RotateCcw className="size-4" />
            {t.business.previewRestart}
          </Button>
        )}
      </div>
    </div>
  )
}

function Bubble({ direction, body }: Message) {
  const client = direction === 'inbound'
  return (
    <li className={cn('flex items-end gap-2', client && 'flex-row-reverse')}>
      <span
        aria-hidden="true"
        className={cn(
          'flex size-7 shrink-0 items-center justify-center rounded-full',
          client
            ? 'bg-foreground text-background'
            : 'bg-accent text-accent-foreground',
        )}
      >
        {client ? <User className="size-3.5" /> : <Bot className="size-3.5" />}
      </span>
      <p
        className={cn(
          'max-w-[80%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-line',
          client
            ? 'bg-foreground text-background rounded-br-md'
            : 'bg-card rounded-bl-md border',
        )}
      >
        <span className="sr-only">
          {client ? t.business.previewClient : t.business.previewAssistant}{' '}
          :{' '}
        </span>
        {body}
      </p>
    </li>
  )
}

// What the lead would hold so far.
function Understood({ result }: { result: AssistantPreviewResponse | null }) {
  const fields = result?.fields
  const rows = fields
    ? [
        [t.lead.name, fields.callerName],
        [t.lead.area, fields.address],
        [t.lead.job, fields.jobDescription],
        [t.lead.callback, fields.callbackTime],
        [t.lead.urgencyLabel, fields.urgency && t.lead.urgency[fields.urgency]],
        [t.lead.service, fields.serviceName],
      ].filter((row): row is [string, string] => Boolean(row[1]))
    : []
  const badges = fields
    ? [
        ...(fields.fitIssue ? [t.lead.fit[fields.fitIssue]] : []),
        ...fields.flags.map((flag) => t.lead.flags[flag]),
      ]
    : []

  return (
    <section className="bg-card flex flex-col gap-3 rounded-xl border p-4">
      <h3 className="text-sm font-semibold">{t.business.previewUnderstood}</h3>
      {rows.length === 0 && badges.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          {t.business.previewNothingYet}
        </p>
      ) : (
        <dl className="flex flex-col gap-2 text-sm">
          {rows.map(([label, value]) => (
            <div key={label} className="flex flex-col">
              <dt className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                {label}
              </dt>
              <dd className="font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {badges.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {badges.map((label) => (
            <Badge key={label} variant="outline">
              {label}
            </Badge>
          ))}
        </div>
      )}
      {fields && fields.openQuestions.length > 0 && (
        <div className="flex flex-col gap-1">
          <span className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
            {t.lead.questions}
          </span>
          <ul className="list-disc pl-5 text-sm">
            {fields.openQuestions.map((question) => (
              <li key={question}>{question}</li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
