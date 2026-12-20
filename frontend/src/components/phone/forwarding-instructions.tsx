import { forwardingCodes } from '#/lib/phone'
import { t } from '#/lib/i18n'

export function ForwardingInstructions({ e164 }: { e164: string }) {
  const codes = forwardingCodes(e164)
  const rows = [
    { label: t.phone.forwardingNoAnswer, code: codes.noAnswer },
    { label: t.phone.forwardingBusy, code: codes.busy },
    { label: t.phone.forwardingUnreachable, code: codes.unreachable },
    { label: t.phone.forwardingTurnOff, code: codes.turnOff },
  ]

  return (
    <div className="flex flex-col gap-3 text-sm">
      <p>{t.phone.forwardingIntro}</p>
      <dl className="grid grid-cols-1 gap-2 sm:grid-cols-[auto_1fr] sm:gap-x-4">
        {rows.map((row) => (
          <div key={row.code} className="contents">
            <dt className="text-muted-foreground">{row.label}</dt>
            <dd>
              <a
                href={`tel:${encodeURIComponent(row.code)}`}
                className="font-mono text-base font-semibold underline"
              >
                {row.code}
              </a>
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-muted-foreground">{t.phone.forwardingNote}</p>
      <p className="text-muted-foreground">{t.phone.forwardingTest}</p>
    </div>
  )
}
