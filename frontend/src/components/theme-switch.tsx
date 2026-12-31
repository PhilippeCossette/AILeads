import { Monitor, Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import {
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from '#/components/ui/dropdown-menu'
import { t } from '#/lib/i18n'

const THEMES = [
  { value: 'light', label: t.nav.themeLight, icon: Sun },
  { value: 'dark', label: t.nav.themeDark, icon: Moon },
  { value: 'system', label: t.nav.themeSystem, icon: Monitor },
] as const

// Light / dark / system, side by side in a dropdown menu. Remembered on this
// device; system follows the phone or computer setting.
export function ThemeSwitch() {
  const { theme, setTheme } = useTheme()
  return (
    <>
      <DropdownMenuLabel className="text-muted-foreground text-xs font-medium">
        {t.nav.theme}
      </DropdownMenuLabel>
      <DropdownMenuRadioGroup
        value={theme}
        onValueChange={setTheme}
        aria-label={t.nav.theme}
        className="bg-muted mx-1 mb-1 grid grid-cols-3 gap-1 rounded-xl p-1"
      >
        {THEMES.map(({ value, label, icon: Icon }) => (
          <DropdownMenuRadioItem
            key={value}
            value={value}
            // Keep the menu open so the result shows.
            onSelect={(event) => event.preventDefault()}
            // The first span is the default radio dot: the raised pill replaces it.
            className="text-muted-foreground data-[state=checked]:bg-card data-[state=checked]:text-foreground data-[state=checked]:shadow-sm cursor-pointer flex-col justify-center gap-1 rounded-lg px-1 py-1.5 text-xs font-medium [&>span:first-child]:hidden"
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </>
  )
}
