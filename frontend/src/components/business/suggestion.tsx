import type { ReactNode } from 'react'
import { Check, Sparkles, X } from 'lucide-react'
import { Badge } from '#/components/ui/badge'
import { Button } from '#/components/ui/button'
import { t } from '#/lib/i18n'
import { cn } from '#/lib/utils'

// Highlight for anything the AI filled in, until he accepts or removes it.
export const SUGGESTED_RING =
  'ring-primary/60 ring-offset-background rounded-lg ring-2 ring-offset-4'

export function SuggestionBadge() {
  return (
    <Badge variant="secondary" className="gap-1">
      <Sparkles className="size-3" aria-hidden="true" />
      {t.business.suggestion}
    </Badge>
  )
}

// « Suggestion IA · Accepter · Retirer »
export function SuggestionActions({
  onAccept,
  onRemove,
}: {
  onAccept: () => void
  onRemove: () => void
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <SuggestionBadge />
      <Button
        type="button"
        size="sm"
        variant="outline"
        className="h-7 gap-1"
        onClick={onAccept}
      >
        <Check className="size-3.5" />
        {t.business.suggestionAccept}
      </Button>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        className="h-7 gap-1"
        onClick={onRemove}
      >
        <X className="size-3.5" />
        {t.business.suggestionRemove}
      </Button>
    </div>
  )
}

// A field the AI may have filled: highlighted, with its actions below.
export function SuggestedField({
  active,
  onAccept,
  onRemove,
  children,
}: {
  active: boolean
  onAccept: () => void
  onRemove: () => void
  children: ReactNode
}) {
  return (
    <div className={cn('flex flex-col gap-2', active && SUGGESTED_RING)}>
      {children}
      {active && <SuggestionActions onAccept={onAccept} onRemove={onRemove} />}
    </div>
  )
}
