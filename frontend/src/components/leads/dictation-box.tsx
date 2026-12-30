import { useId, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import type { LeadDraft } from 'backend/src/contracts/lead'
import { Mic, Square } from 'lucide-react'
import { FormAlert } from '#/components/form/form-alert'
import { Button } from '#/components/ui/button'
import { Label } from '#/components/ui/label'
import { Textarea } from '#/components/ui/textarea'
import { useDictation } from '#/hooks/use-dictation'
import { ApiError, draftLead } from '#/lib/api'
import { LEAD_DRAFT_TEXT_MAX } from '#/lib/forms/lead'
import { t } from '#/lib/i18n'

// He talks (or types), then AI fills the form below. Nothing is saved here.
export function DictationBox({
  onDraft,
}: {
  onDraft: (draft: LeadDraft) => void
}) {
  const id = useId()
  const [text, setText] = useState('')
  const dictation = useDictation((spoken) =>
    setText(spoken.slice(0, LEAD_DRAFT_TEXT_MAX)),
  )
  const draft = useMutation({ mutationFn: draftLead, onSuccess: onDraft })

  return (
    <div className="flex flex-col gap-3">
      {dictation.supported ? (
        <Button
          type="button"
          size="lg"
          variant={dictation.listening ? 'destructive' : 'default'}
          className="self-start"
          onClick={() =>
            dictation.listening ? dictation.stop() : dictation.start(text)
          }
        >
          {dictation.listening ? <Square /> : <Mic />}
          {dictation.listening ? t.leadForm.micStop : t.leadForm.micStart}
        </Button>
      ) : (
        <p className="text-muted-foreground text-sm">
          {t.leadForm.dictationNoMic}
        </p>
      )}
      {dictation.listening && (
        <p role="status" className="text-sm">
          {t.leadForm.micListening}
        </p>
      )}
      {dictation.error && (
        <FormAlert>
          {dictation.error === 'blocked'
            ? t.leadForm.micBlocked
            : t.leadForm.micError}
        </FormAlert>
      )}
      <Label htmlFor={id}>{t.leadForm.dictationLabel}</Label>
      <Textarea
        id={id}
        rows={4}
        maxLength={LEAD_DRAFT_TEXT_MAX}
        placeholder={t.leadForm.dictationPlaceholder}
        value={text}
        readOnly={dictation.listening}
        onChange={(event) => setText(event.target.value)}
      />
      <Button
        type="button"
        variant="secondary"
        className="self-start"
        disabled={!text.trim() || dictation.listening || draft.isPending}
        onClick={() => draft.mutate({ text })}
      >
        {draft.isPending ? t.leadForm.filling : t.leadForm.fill}
      </Button>
      {draft.isSuccess && (
        <FormAlert tone="success">{t.leadForm.filled}</FormAlert>
      )}
      {draft.isError && (
        <FormAlert>
          {draft.error instanceof ApiError && draft.error.status === 429
            ? t.leadForm.draftTooMany
            : t.leadForm.draftError}
        </FormAlert>
      )}
    </div>
  )
}
