import { Moon, Sun } from 'lucide-react'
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
] as const

// Light / dark, side by side in a dropdown menu. Remembered on this device.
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
        className="bg-muted mx-1 mb-1 grid grid-cols-2 gap-1 rounded-xl p-1"
      >
        {THEMES.map(({ value, label, icon: Icon }) => (
          <DropdownMenuRadioItem
            key={value}
            value={value}
            // Keep the menu open so he sees the result.
            onSelect={(event) => event.preventDefault()}
            // The first span is the default radio dot: the white pill replaces it.
            className="text-muted-foreground data-[state=checked]:bg-selected data-[state=checked]:text-foreground cursor-pointer justify-center rounded-lg px-2 py-1.5 font-medium data-[state=checked]:shadow-xs [&>span:first-child]:hidden"
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </>
  )
}
