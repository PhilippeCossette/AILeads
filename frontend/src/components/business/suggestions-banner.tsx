import { Sparkles, X } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { t } from '#/lib/i18n'

// « monsite.ca/services »: short enough for a line.
function pageLabel(url: string): string {
  try {
    const { hostname, pathname } = new URL(url)
    const path = pathname === '/' ? '' : pathname
    return `${hostname.replace(/^www\./, '')}${path}`
  } catch {
    return url
  }
}

// After the pre-fill: what to do now, and the pages the AI read.
export function SuggestionsBanner({
  sources,
  onClose,
}: {
  sources: string[]
  onClose: () => void
}) {
  return (
    <div
      role="status"
      className="bg-warning/10 border-warning/50 flex items-start gap-3 rounded-xl border p-4"
    >
      <Sparkles
        className="text-foreground mt-0.5 size-5 shrink-0"
        aria-hidden="true"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
        <p className="font-medium">{t.business.prefillReview}</p>
        {sources.length > 0 && (
          <p className="text-muted-foreground">
            {t.business.prefillSources}{' '}
            {sources.map((url, index) => (
              <span key={url}>
                {index > 0 && ', '}
                <a
                  href={url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="underline-offset-2 hover:underline"
                >
                  {pageLabel(url)}
                </a>
              </span>
            ))}
          </p>
        )}
      </div>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-8 shrink-0"
        aria-label={t.business.prefillClose}
        onClick={onClose}
      >
        <X className="size-4" />
      </Button>
    </div>
  )
}
