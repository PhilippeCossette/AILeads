import { RadioGroup } from 'radix-ui'
import { cn } from '#/lib/utils'

export type Choice<T extends string> = { value: T; label: string }

// A short list of choices, all visible: one tap instead of a dropdown.
export function ChoiceChips<T extends string>({
  labelId,
  value,
  options,
  onChange,
}: {
  labelId: string
  value: T
  options: readonly Choice<T>[]
  onChange: (value: T) => void
}) {
  return (
    <RadioGroup.Root
      aria-labelledby={labelId}
      value={value}
      onValueChange={(next) => onChange(next as T)}
      className="flex flex-wrap gap-2"
    >
      {options.map((option) => (
        <RadioGroup.Item
          key={option.value}
          value={option.value}
          className={cn(
            'hover:bg-accent focus-visible:ring-ring/50 h-10 cursor-pointer rounded-full border px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-[3px] sm:h-9',
            'data-[state=checked]:border-foreground data-[state=checked]:bg-foreground data-[state=checked]:text-background',
          )}
        >
          {option.label}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  )
}
