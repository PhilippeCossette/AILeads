import { LayoutGrid, Rows3 } from 'lucide-react'
import { ToggleGroup, ToggleGroupItem } from '#/components/ui/toggle-group'
import type { LeadView } from '#/hooks/use-lead-view'
import { t } from '#/lib/i18n'

type Props = { value: LeadView; onChange: (view: LeadView) => void }

// Hidden on phones, where the cards are always used.
export function LeadViewToggle({ value, onChange }: Props) {
  return (
    <ToggleGroup
      type="single"
      variant="outline"
      value={value}
      aria-label={t.leads.view}
      className="bg-card hidden md:flex"
      onValueChange={(next) => {
        if (next === 'table' || next === 'cards') onChange(next)
      }}
    >
      <ToggleGroupItem
        value="table"
        aria-label={t.leads.viewTable}
        className="h-10 gap-2 px-3"
      >
        <Rows3 className="size-4" />
        <span className="hidden lg:inline">{t.leads.viewTable}</span>
      </ToggleGroupItem>
      <ToggleGroupItem
        value="cards"
        aria-label={t.leads.viewCards}
        className="h-10 gap-2 px-3"
      >
        <LayoutGrid className="size-4" />
        <span className="hidden lg:inline">{t.leads.viewCards}</span>
      </ToggleGroupItem>
    </ToggleGroup>
  )
}
