import { useId } from 'react'
import { Input } from '#/components/ui/input'
import { Label } from '#/components/ui/label'
import { t } from '#/lib/i18n'
import { LEAD_SEARCH_MAX } from '#/lib/leads'

type Props = {
  value: string
  onChange: (value: string) => void
}

export function LeadSearch({ value, onChange }: Props) {
  const id = useId()
  return (
    <div>
      <Label htmlFor={id} className="sr-only">
        {t.leads.searchLabel}
      </Label>
      <Input
        id={id}
        type="search"
        inputMode="search"
        autoComplete="off"
        maxLength={LEAD_SEARCH_MAX}
        placeholder={t.leads.searchPlaceholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  )
}
