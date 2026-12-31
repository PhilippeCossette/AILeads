import { forwardingCodes } from '#/lib/phone'
import { t } from '#/lib/i18n'

// Tapping a code on the phone opens the dialer with it filled in.
function DialCode({ code }: { code: string }) {
  return (
    <a
      href={`tel:${encodeURIComponent(code)}`}
      className="font-mono text-base font-semibold underline"
    >
      {code}
    </a>
  )
}

export function ForwardingInstructions({ e164 }: { e164: string }) {
  const codes = forwardingCodes(e164)
  const rows = [
    { label: t.phone.forwardingNoAnswer, code: codes.noAnswer },
    { label: t.phone.forwardingBusy, code: codes.busy },
    { label: t.phone.forwardingUnreachable, code: codes.unreachable },
    { label: t.phone.forwardingTurnOff, code: codes.turnOff },
  ]

  return (
    <div className="flex flex-col gap-4 text-sm">
      <p>{t.phone.forwardingIntro}</p>

      <div className="bg-muted flex flex-col gap-1 rounded-lg p-4">
        <span className="font-medium">{t.phone.forwardingAll}</span>
        <DialCode code={codes.all} />
      </div>

      <p className="rounded-lg border border-warning/50 bg-warning/20 p-3 text-foreground">
        {t.phone.forwardingDeclineTip}
      </p>

      <div className="flex flex-col gap-2">
        <p className="text-muted-foreground">{t.phone.forwardingOneByOne}</p>
        <dl className="grid grid-cols-1 gap-2 sm:grid-cols-[auto_1fr] sm:gap-x-4">
          {rows.map((row) => (
            <div key={row.code} className="contents">
              <dt className="text-muted-foreground">{row.label}</dt>
              <dd>
                <DialCode code={row.code} />
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <p className="text-muted-foreground">{t.phone.forwardingNote}</p>
      <p className="text-muted-foreground">{t.phone.forwardingTest}</p>
    </div>
  )
}
