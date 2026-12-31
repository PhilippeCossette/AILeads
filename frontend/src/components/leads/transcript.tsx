import { Sparkles } from 'lucide-react'
import { t } from '#/lib/i18n'

export function Transcript({ text }: { text: string }) {
  return (
    <figure className="bg-muted/60 flex flex-col gap-2 rounded-lg border-l-4 border-l-primary/40 p-4">
      <figcaption className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium">
        <Sparkles className="size-3.5" aria-hidden="true" />
        {t.lead.autoTranscript}
      </figcaption>
      <blockquote className="text-sm leading-relaxed whitespace-pre-line">
        {text}
      </blockquote>
    </figure>
  )
}
