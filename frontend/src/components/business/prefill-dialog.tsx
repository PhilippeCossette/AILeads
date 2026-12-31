import { useEffect, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import type { BusinessProfileDraft } from 'backend/src/contracts/business'
import { Check, Circle, Loader2, Sparkles } from 'lucide-react'
import { FormAlert } from '#/components/form/form-alert'
import { useAppForm } from '#/components/form/form'
import { Button } from '#/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '#/components/ui/dialog'
import { ApiError, suggestBusinessProfile } from '#/lib/api'
import { submitHandler } from '#/lib/form-submit'
import { prefillFormSchema } from '#/lib/forms/business'
import { t } from '#/lib/i18n'

function errorMessage(err: unknown): string {
  if (err instanceof ApiError) {
    if (err.status === 422) return t.business.prefillUnreadable
    if (err.status === 429) return t.business.prefillTooMany
    if (err.status === 400) return t.validation.website
  }
  return t.business.prefillError
}

// « Préremplir avec l'IA »: the site to read, then a wait of up to a minute.
export function PrefillDialog({
  website,
  onDraft,
}: {
  website: string | null
  onDraft: (draft: BusinessProfileDraft) => void
}) {
  const [open, setOpen] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const suggest = useMutation({ mutationFn: suggestBusinessProfile })

  const form = useAppForm({
    defaultValues: { website: website ?? '' },
    validators: { onSubmit: prefillFormSchema },
    onSubmit: async ({ value }) => {
      setError(null)
      try {
        const draft = await suggest.mutateAsync({
          website: value.website.trim(),
        })
        setOpen(false)
        onDraft(draft)
      } catch (err) {
        setError(errorMessage(err))
      }
    },
  })

  return (
    <Dialog
      open={open}
      // It can't be closed while the site is being read.
      onOpenChange={(next) => {
        if (!suggest.isPending) setOpen(next)
      }}
    >
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2 self-start">
          <Sparkles className="size-4" />
          {t.business.prefill}
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t.business.prefillTitle}</DialogTitle>
          <DialogDescription>{t.business.prefillDescription}</DialogDescription>
        </DialogHeader>
        {suggest.isPending ? (
          <PrefillProgress />
        ) : (
          <form
            onSubmit={submitHandler(form)}
            noValidate
            className="flex flex-col gap-4"
          >
            <form.AppField name="website">
              {(field) => (
                <field.TextField
                  label={t.business.prefillWebsite}
                  placeholder={t.business.websitePlaceholder}
                  type="url"
                  inputMode="url"
                  autoComplete="url"
                  autoFocus
                />
              )}
            </form.AppField>
            {error && <FormAlert>{error}</FormAlert>}
            <DialogFooter>
              <form.AppForm>
                <form.SubmitButton
                  label={t.business.prefillSubmit}
                  pendingLabel={t.business.prefillSteps[0]}
                />
              </form.AppForm>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

const STEP_MS = 8_000

// The model gives no progress: the steps move on a timer, the last one
// stays until the answer comes.
function PrefillProgress() {
  const steps = t.business.prefillSteps
  const [current, setCurrent] = useState(0)
  useEffect(() => {
    const timer = setInterval(
      () => setCurrent((step) => Math.min(step + 1, steps.length - 1)),
      STEP_MS,
    )
    return () => clearInterval(timer)
  }, [steps.length])

  return (
    <div className="flex flex-col gap-4" aria-live="polite" aria-busy="true">
      <ol className="flex flex-col gap-3">
        {steps.map((label, index) => (
          <li
            key={label}
            className={
              index > current
                ? 'text-muted-foreground flex items-center gap-2 text-sm'
                : 'flex items-center gap-2 text-sm font-medium'
            }
          >
            {index < current ? (
              <Check className="text-foreground size-4" aria-hidden="true" />
            ) : index === current ? (
              <Loader2
                className="text-foreground size-4 animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
            ) : (
              <Circle className="size-4" aria-hidden="true" />
            )}
            {label}
          </li>
        ))}
      </ol>
      <p className="text-muted-foreground text-sm">{t.business.prefillWait}</p>
    </div>
  )
}
