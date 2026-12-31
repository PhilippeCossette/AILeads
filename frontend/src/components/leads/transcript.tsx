import { Sparkles } from 'lucide-react'
import { useState } from 'react'
import { Button } from '#/components/ui/button'
import { t } from '#/lib/i18n'

// The cleaned transcript when there is one, with the machine's original a
// click away.
export function Transcript({
  original,
  clean,
}: {
  original: string
  clean: string | null
}) {
  const [showOriginal, setShowOriginal] = useState(false)
  const showClean = clean !== null && !showOriginal
  return (
    <figure className="bg-muted/60 flex flex-col gap-2 rounded-lg border-l-4 border-l-primary/40 p-4">
      <figcaption className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium">
        <Sparkles className="size-3.5" aria-hidden="true" />
        {showClean ? t.lead.cleanTranscript : t.lead.autoTranscript}
      </figcaption>
      <blockquote className="text-sm leading-relaxed whitespace-pre-line">
        {showClean ? clean : original}
      </blockquote>
      {clean !== null && (
        <Button
          type="button"
          variant="link"
          size="sm"
          className="h-auto self-start p-0 text-xs"
          aria-pressed={showOriginal}
          onClick={() => setShowOriginal((value) => !value)}
        >
          {showOriginal
            ? t.lead.showCleanTranscript
            : t.lead.showOriginalTranscript}
        </Button>
      )}
    </figure>
  )
}
