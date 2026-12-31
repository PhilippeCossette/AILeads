import type { PhoneSetup } from 'backend/src/contracts/organization'
import { Building2, Check, Minus, Smartphone } from 'lucide-react'
import { RadioGroup, RadioGroupItem } from '#/components/ui/radio-group'
import { t } from '#/lib/i18n'
import { cn } from '#/lib/utils'

const OPTIONS = [
  { value: 'forward', icon: Smartphone },
  { value: 'business_number', icon: Building2 },
] as const satisfies readonly { value: PhoneSetup; icon: unknown }[]

function isPhoneSetup(value: string): value is PhoneSetup {
  return OPTIONS.some((option) => option.value === value)
}

type Props = {
  value: PhoneSetup | null
  onChange: (value: PhoneSetup) => void
  disabled?: boolean
}

// Keep my cell vs. a business number, each with its pros and cons.
// A radio group: arrow keys move between the two cards.
export function PhoneSetupChoice({ value, onChange, disabled }: Props) {
  const s = t.phoneSetup
  return (
    <RadioGroup
      value={value ?? ''}
      disabled={disabled}
      onValueChange={(next) => {
        if (isPhoneSetup(next)) onChange(next)
      }}
      className="grid gap-4 md:grid-cols-2"
    >
      {OPTIONS.map(({ value: option, icon: Icon }) => {
        const copy = s.options[option]
        const selected = value === option
        const id = `phone-setup-${option}`
        return (
          <label
            key={option}
            htmlFor={id}
            className={cn(
              'bg-card relative flex cursor-pointer flex-col gap-4 rounded-xl border p-5 text-left shadow-xs transition-[border-color,box-shadow]',
              'hover:border-primary/40 has-[:focus-visible]:ring-ring has-[:focus-visible]:ring-2',
              selected && 'border-primary ring-primary ring-1',
              disabled && 'cursor-not-allowed opacity-70',
            )}
          >
            <div className="flex items-start gap-3">
              <span
                className={cn(
                  'flex size-10 shrink-0 items-center justify-center rounded-lg transition-colors',
                  selected
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-accent text-accent-foreground',
                )}
              >
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-primary text-xs font-semibold tracking-wide uppercase">
                  {copy.tag}
                </span>
                <span className="text-base leading-tight font-semibold">
                  {copy.title}
                </span>
              </div>
              <RadioGroupItem id={id} value={option} className="mt-1" />
            </div>

            <p className="text-muted-foreground text-sm">{copy.summary}</p>

            <div className="flex flex-col gap-3 border-t pt-4">
              <ProsCons title={s.pros} items={copy.pros} kind="pro" />
              <ProsCons title={s.cons} items={copy.cons} kind="con" />
            </div>
          </label>
        )
      })}
    </RadioGroup>
  )
}

function ProsCons({
  title,
  items,
  kind,
}: {
  title: string
  items: readonly string[]
  kind: 'pro' | 'con'
}) {
  const Icon = kind === 'pro' ? Check : Minus
  return (
    <div className="flex flex-col gap-2">
      <span className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
        {title}
      </span>
      <ul className="flex flex-col gap-2">
        {items.map((item) => (
          <li key={item} className="flex gap-2 text-sm">
            <span
              aria-hidden="true"
              className={cn(
                'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full',
                kind === 'pro'
                  ? 'bg-success-soft text-success'
                  : 'bg-warning-soft text-amber-700 dark:text-amber-300',
              )}
            >
              <Icon className="size-3" strokeWidth={3} />
            </span>
            {item}
          </li>
        ))}
      </ul>
    </div>
  )
}
