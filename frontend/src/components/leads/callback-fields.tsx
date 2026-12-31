import { useId, useState } from 'react'
import { ChoiceChips } from '#/components/form/choice-chips'
import { FieldTitle } from '#/components/ui/field'
import { Input } from '#/components/ui/input'
import { callbackPeriods, localDay } from '#/lib/forms/lead'
import type { CallbackPeriod, LeadFormValues } from '#/lib/forms/lead'
import { t } from '#/lib/i18n'

type Day = 'none' | 'today' | 'tomorrow' | 'other'
const DAYS = (['none', 'today', 'tomorrow', 'other'] as const).map((value) => ({
  value,
  label: t.leadForm.callbackDays[value],
}))

type Props = {
  values: Pick<
    LeadFormValues,
    'callbackDate' | 'callbackPeriod' | 'callbackCustom' | 'callbackNote'
  >
  // Label of a window that is none of the periods (« après 17 h »).
  customLabel: string | null
  toCheck: boolean
  onDate: (date: string) => void
  onPeriod: (period: CallbackPeriod) => void
  onNote: (note: string) => void
}

// When to call back: a day in one tap, then the time of day. Without a day,
// a free note.
export function CallbackFields({
  values,
  customLabel,
  toCheck,
  onDate,
  onPeriod,
  onNote,
}: Props) {
  const dayId = useId()
  const periodId = useId()
  // « Autre date » picked, but no date yet.
  const [picking, setPicking] = useState(false)
  const { callbackDate: date, callbackCustom: custom } = values
  const today = localDay(0)
  const tomorrow = localDay(1)
  const day: Day = picking
    ? 'other'
    : date === ''
      ? 'none'
      : date === today
        ? 'today'
        : date === tomorrow
          ? 'tomorrow'
          : 'other'

  function pickDay(next: Day) {
    setPicking(next === 'other')
    onDate(next === 'today' ? today : next === 'tomorrow' ? tomorrow : '')
  }

  // « Comme convenu » only for a window that is none of the periods.
  const periods: CallbackPeriod[] = custom
    ? ['custom', ...callbackPeriods]
    : [...callbackPeriods]

  return (
    <div className="flex flex-col gap-3">
      <FieldTitle id={dayId}>{t.leadForm.callbackDay}</FieldTitle>
      <ChoiceChips
        labelId={dayId}
        value={day}
        options={DAYS}
        onChange={pickDay}
      />
      {day === 'other' && (
        <Input
          type="date"
          aria-label={t.leadForm.callbackDate}
          max="9999-12-31"
          value={date}
          onChange={(event) => onDate(event.target.value)}
          className="h-11 sm:h-9 sm:w-56"
        />
      )}
      {day === 'none' && (
        <Input
          aria-label={t.leadForm.callbackNote}
          autoComplete="off"
          maxLength={200}
          placeholder={t.leadForm.callbackNotePlaceholder}
          value={values.callbackNote}
          onChange={(event) => onNote(event.target.value)}
          className="h-11 sm:h-9"
        />
      )}
      {date !== '' && (
        <>
          <span id={periodId} className="sr-only">
            {t.leadForm.callbackPeriod}
          </span>
          <ChoiceChips
            labelId={periodId}
            value={values.callbackPeriod}
            options={periods.map((value) => ({
              value,
              label:
                value === 'custom' && customLabel
                  ? customLabel
                  : t.leadForm.callbackPeriods[value],
            }))}
            onChange={onPeriod}
          />
        </>
      )}
      {toCheck && (
        <p className="text-primary-text text-sm font-medium">
          {t.leadForm.toCheckTime}
        </p>
      )}
    </div>
  )
}
