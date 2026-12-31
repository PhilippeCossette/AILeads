import { useId } from 'react'
import { Search, X } from 'lucide-react'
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
    <div className="relative w-full min-w-0 sm:w-72">
      <Label htmlFor={id} className="sr-only">
        {t.leads.searchLabel}
      </Label>
      <Search
        aria-hidden="true"
        className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
      />
      <Input
        id={id}
        type="search"
        inputMode="search"
        autoComplete="off"
        maxLength={LEAD_SEARCH_MAX}
        placeholder={t.leads.searchPlaceholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="bg-card h-10 pr-9 pl-9 [&::-webkit-search-cancel-button]:hidden"
      />
      {value && (
        <button
          type="button"
          aria-label={t.leads.clearSearch}
          onClick={() => onChange('')}
          className="text-muted-foreground hover:text-foreground focus-visible:ring-ring absolute top-1/2 right-2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full focus-visible:ring-2 focus-visible:outline-none"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  )
}
