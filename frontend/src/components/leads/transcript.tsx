import { t } from '#/lib/i18n'

export function Transcript({ text }: { text: string }) {
  return (
    <div className="flex flex-col gap-1">
      <p className="text-muted-foreground text-xs">{t.lead.autoTranscript}</p>
      <p className="whitespace-pre-line">{text}</p>
    </div>
  )
}
