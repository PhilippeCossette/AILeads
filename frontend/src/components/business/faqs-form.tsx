import { useEffect, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type {
  BusinessFaq,
  BusinessProfileDraft,
} from 'backend/src/contracts/business'
import { Check, Plus, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  SUGGESTED_RING,
  SuggestionActions,
} from '#/components/business/suggestion'
import { FormAlert } from '#/components/form/form-alert'
import { useAppForm } from '#/components/form/form'
import { Button } from '#/components/ui/button'
import { putFaqs } from '#/lib/api'
import { submitHandler } from '#/lib/form-submit'
import {
  FAQS_MAX,
  emptyFaqRow,
  faqsFormSchema,
  toFaqRows,
  toFaqsInput,
} from '#/lib/forms/business'
import { withSuggestedFaqs } from '#/lib/forms/suggestions'
import { t } from '#/lib/i18n'
import { cn } from '#/lib/utils'
import { faqsQuery } from '#/lib/queries'

// His own answers to the questions clients often ask. draft: questions the
// AI read on his site, added as rows to accept or remove.
export function FaqsForm({
  faqs,
  draft,
}: {
  faqs: BusinessFaq[]
  draft: BusinessProfileDraft | null
}) {
  const queryClient = useQueryClient()
  const [error, setError] = useState<string | null>(null)

  const form = useAppForm({
    defaultValues: { faqs: toFaqRows(faqs) },
    validators: { onSubmit: faqsFormSchema },
    onSubmit: async ({ value }) => {
      setError(null)
      try {
        const saved = await putFaqs(toFaqsInput(value))
        queryClient.setQueryData(faqsQuery.queryKey, saved)
        // Suggestions still waiting stay at the end.
        form.reset({
          faqs: [
            ...toFaqRows(saved.faqs),
            ...value.faqs.filter((row) => row.suggested),
          ],
        })
        toast.success(t.common.saved)
      } catch {
        setError(t.business.saveError)
      }
    },
  })

  useEffect(() => {
    if (!draft) return
    form.setFieldValue('faqs', (rows) => withSuggestedFaqs(rows, draft.faqs))
  }, [draft, form])

  return (
    <form
      onSubmit={submitHandler(form)}
      noValidate
      className="flex flex-col gap-4"
    >
      <form.Field name="faqs" mode="array">
        {(list) => (
          <>
            {list.state.value.length === 0 ? (
              <p className="text-muted-foreground bg-muted/50 rounded-lg px-4 py-3 text-sm">
                {t.business.faqsEmpty}
              </p>
            ) : (
              <ol className="flex flex-col gap-3">
                {list.state.value.map((_, i) => (
                  <form.Subscribe
                    key={i}
                    // Its own flag: the list re-renders only on add or remove.
                    selector={(state) =>
                      state.values.faqs[i]?.suggested === true
                    }
                  >
                    {(suggested) => (
                      <li
                        className={cn(
                          'bg-background flex items-start gap-3 rounded-xl border p-4',
                          suggested && SUGGESTED_RING,
                        )}
                      >
                        <div className="flex min-w-0 flex-1 flex-col gap-3">
                          <form.AppField name={`faqs[${i}].question`}>
                            {(field) => (
                              <field.TextField
                                label={t.business.faqQuestion}
                                placeholder={t.business.faqQuestionPlaceholder}
                                autoComplete="off"
                              />
                            )}
                          </form.AppField>
                          <form.AppField name={`faqs[${i}].answer`}>
                            {(field) => (
                              <field.TextareaField
                                label={t.business.faqAnswer}
                                placeholder={t.business.faqAnswerPlaceholder}
                                maxLength={400}
                                rows={2}
                              />
                            )}
                          </form.AppField>
                          {suggested && (
                            <SuggestionActions
                              onAccept={() =>
                                form.setFieldValue(
                                  `faqs[${i}].suggested`,
                                  false,
                                )
                              }
                              onRemove={() => list.removeValue(i)}
                            />
                          )}
                        </div>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-destructive mt-5"
                          aria-label={t.business.faqRemove}
                          onClick={() => list.removeValue(i)}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </li>
                    )}
                  </form.Subscribe>
                ))}
              </ol>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="outline"
                className="gap-2"
                disabled={list.state.value.length >= FAQS_MAX}
                onClick={() => list.pushValue(emptyFaqRow())}
              >
                <Plus className="size-4" />
                {t.business.faqAdd}
              </Button>
              {list.state.value.length >= FAQS_MAX && (
                <span className="text-muted-foreground text-sm">
                  {t.business.faqsMax(FAQS_MAX)}
                </span>
              )}
            </div>
            <form.Subscribe
              selector={(state) =>
                state.values.faqs.some((row) => row.suggested)
              }
            >
              {(pending) =>
                pending && (
                  <div className="flex flex-wrap items-center gap-3">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="gap-1"
                      onClick={() =>
                        form.setFieldValue('faqs', (rows) =>
                          rows.map((row) => ({ ...row, suggested: false })),
                        )
                      }
                    >
                      <Check className="size-3.5" />
                      {t.business.suggestionAcceptAll}
                    </Button>
                    <p className="text-muted-foreground text-sm">
                      {t.business.suggestionsPending}
                    </p>
                  </div>
                )
              }
            </form.Subscribe>
          </>
        )}
      </form.Field>

      {error && <FormAlert>{error}</FormAlert>}
      <form.AppForm>
        <form.SubmitButton
          variant="strong"
          label={t.common.save}
          pendingLabel={t.common.saving}
          className="self-start"
        />
      </form.AppForm>
    </form>
  )
}
