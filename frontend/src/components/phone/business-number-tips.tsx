import { Check, Info } from 'lucide-react'
import { t } from '#/lib/i18n'
import { formatPhoneNumber } from '#/lib/phone'

// Business-number mode: where to publish the number, and today's limit.
export function BusinessNumberTips({ e164 }: { e164: string }) {
  const c = t.onboarding.connect
  return (
    <div className="flex flex-col gap-4 text-sm">
      <div className="bg-primary text-primary-foreground flex flex-col gap-1 rounded-xl p-5">
        <span className="text-xs font-semibold tracking-wide uppercase opacity-80">
          {t.phone.businessNumberSection}
        </span>
        <span className="text-2xl font-bold tracking-tight tabular-nums">
          {formatPhoneNumber(e164)}
        </span>
      </div>
      <p>{c.businessIntro}</p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {c.businessPlaces.map((place) => (
          <li key={place} className="flex items-center gap-2">
            <Check
              className="text-success size-4 shrink-0"
              aria-hidden="true"
            />
            {place}
          </li>
        ))}
      </ul>
      <p className="bg-warning-soft flex gap-2 rounded-lg p-3 text-amber-900 dark:text-amber-100">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        {c.businessNow}
      </p>
    </div>
  )
}
