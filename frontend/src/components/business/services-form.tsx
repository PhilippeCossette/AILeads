import { useEffect, useId, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type {
  BusinessProfileDraft,
  BusinessService,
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
import { Label } from '#/components/ui/label'
import { Switch } from '#/components/ui/switch'
import { ToggleGroup, ToggleGroupItem } from '#/components/ui/toggle-group'
import { putServices } from '#/lib/api'
import { submitHandler } from '#/lib/form-submit'
import {
  SERVICES_MAX,
  emptyServiceRow,
  priceKinds,
  priceUnits,
  servicesFormSchema,
  toServiceRows,
  toServicesInput,
} from '#/lib/forms/business'
import type { PriceKind } from '#/lib/forms/business'
import { withSuggestedServices } from '#/lib/forms/suggestions'
import { t } from '#/lib/i18n'
import { cn } from '#/lib/utils'
import { leadKeys, servicesQuery } from '#/lib/queries'

const unitOptions = priceUnits.map((value) => ({
  value,
  label: t.business.priceUnits[value],
}))

const isPriceKind = (value: string): value is PriceKind =>
  (priceKinds as readonly string[]).includes(value)

// What he does (and doesn't), with the price he is sure of. The whole list
// is saved at once; the ids come back so leads stay linked. draft: what the
// AI read on his site, added as rows to accept or remove.
export function ServicesForm({
  services,
  draft,
}: {
  services: BusinessService[]
  draft: BusinessProfileDraft | null
}) {
  const queryClient = useQueryClient()
  const offeredId = useId()
  const [error, setError] = useState<string | null>(null)

  const form = useAppForm({
    defaultValues: { services: toServiceRows(services) },
    validators: { onSubmit: servicesFormSchema },
    onSubmit: async ({ value }) => {
      setError(null)
      try {
        const saved = await putServices(toServicesInput(value))
        queryClient.setQueryData(servicesQuery.queryKey, saved)
        // New rows now have an id: the next save must send it. Suggestions
        // still waiting stay at the end.
        form.reset({
          services: [
            ...toServiceRows(saved.services),
            ...value.services.filter((row) => row.suggested),
          ],
        })
        toast.success(t.common.saved)
        // A lead shows its service's name.
        await queryClient.invalidateQueries({ queryKey: leadKeys.all })
      } catch {
        setError(t.business.saveError)
      }
    },
  })

  useEffect(() => {
    if (!draft) return
    form.setFieldValue('services', (rows) =>
      withSuggestedServices(rows, draft.services),
    )
  }, [draft, form])

  // No price, one price, or « entre … et … », and what it is for.
  const priceFields = (index: number) => (
    <form.Field name={`services[${index}].priceKind`}>
      {(kind) => (
        <div className="flex flex-col gap-3">
          <ToggleGroup
            type="single"
            variant="outline"
            value={kind.state.value}
            aria-label={t.business.servicePrice}
            className="w-full sm:w-auto"
            onValueChange={(next) => {
              // Radix sends '' when the active item is tapped again.
              if (isPriceKind(next)) kind.handleChange(next)
            }}
          >
            {priceKinds.map((option) => (
              <ToggleGroupItem
                key={option}
                value={option}
                className="data-[state=on]:bg-accent data-[state=on]:text-accent-foreground h-9 flex-1 px-3 sm:flex-none"
              >
                {t.business.priceKinds[option]}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          {kind.state.value !== 'none' && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-[8rem_8rem_10rem]">
              <form.AppField name={`services[${index}].priceMin`}>
                {(field) => (
                  <field.TextField
                    label={
                      kind.state.value === 'range'
                        ? t.business.priceMin
                        : t.business.priceAmount
                    }
                    inputMode="numeric"
                    autoComplete="off"
                    placeholder="150 $"
                  />
                )}
              </form.AppField>
              {kind.state.value === 'range' && (
                <form.AppField name={`services[${index}].priceMax`}>
                  {(field) => (
                    <field.TextField
                      label={t.business.priceMax}
                      inputMode="numeric"
                      autoComplete="off"
                      placeholder="250 $"
                    />
                  )}
                </form.AppField>
              )}
              <form.AppField name={`services[${index}].priceUnit`}>
                {(field) => (
                  <field.SelectField
                    label={t.business.priceUnit}
                    options={unitOptions}
                  />
                )}
              </form.AppField>
            </div>
          )}
        </div>
      )}
    </form.Field>
  )

  return (
    <form
      onSubmit={submitHandler(form)}
      noValidate
      className="flex flex-col gap-4"
    >
      <form.Field name="services" mode="array">
        {(list) => (
          <>
            {list.state.value.length === 0 ? (
              <p className="text-muted-foreground bg-muted/50 rounded-lg px-4 py-3 text-sm">
                {t.business.servicesEmpty}
              </p>
            ) : (
              <ol className="flex flex-col gap-3">
                {list.state.value.map((row, i) => (
                  <form.Subscribe
                    key={row.id ?? `new-${i}`}
                    // Its own flag: the list re-renders only on add or remove.
                    selector={(state) =>
                      state.values.services[i]?.suggested === true
                    }
                  >
                    {(suggested) => (
                      <li
                        className={cn(
                          'bg-background flex flex-col gap-4 rounded-xl border p-4',
                          suggested && SUGGESTED_RING,
                        )}
                      >
                        <div className="flex items-start gap-3">
                          <div className="min-w-0 flex-1">
                            <form.AppField name={`services[${i}].name`}>
                              {(field) => (
                                <field.TextField
                                  label={t.business.serviceName}
                                  placeholder={
                                    t.business.serviceNamePlaceholder
                                  }
                                  autoComplete="off"
                                />
                              )}
                            </form.AppField>
                          </div>
                          <form.Field name={`services[${i}].offered`}>
                            {(field) => (
                              <div className="flex flex-col items-center gap-2 pt-0.5">
                                <Label
                                  htmlFor={`${offeredId}-${i}`}
                                  className="text-muted-foreground text-xs"
                                >
                                  {field.state.value
                                    ? t.business.serviceOffered
                                    : t.business.serviceNotOffered}
                                </Label>
                                <Switch
                                  id={`${offeredId}-${i}`}
                                  checked={field.state.value}
                                  onCheckedChange={(checked) =>
                                    field.handleChange(checked)
                                  }
                                />
                              </div>
                            )}
                          </form.Field>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="text-muted-foreground hover:text-destructive mt-5"
                            aria-label={t.business.serviceRemove(row.name)}
                            onClick={() => list.removeValue(i)}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>

                        {row.offered && priceFields(i)}

                        <form.AppField name={`services[${i}].note`}>
                          {(field) => (
                            <field.TextField
                              label={t.business.serviceNote}
                              placeholder={t.business.serviceNotePlaceholder}
                              autoComplete="off"
                            />
                          )}
                        </form.AppField>
                        {suggested && (
                          <SuggestionActions
                            onAccept={() =>
                              form.setFieldValue(
                                `services[${i}].suggested`,
                                false,
                              )
                            }
                            onRemove={() => list.removeValue(i)}
                          />
                        )}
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
                disabled={list.state.value.length >= SERVICES_MAX}
                onClick={() => list.pushValue(emptyServiceRow())}
              >
                <Plus className="size-4" />
                {t.business.serviceAdd}
              </Button>
              {list.state.value.length >= SERVICES_MAX && (
                <span className="text-muted-foreground text-sm">
                  {t.business.servicesMax(SERVICES_MAX)}
                </span>
              )}
            </div>
            <form.Subscribe
              selector={(state) =>
                state.values.services.some((row) => row.suggested)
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
                        form.setFieldValue('services', (rows) =>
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
