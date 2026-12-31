import { useRef, useState } from 'react'
import { useLocation } from '@tanstack/react-router'
import { Mic, PencilLine, Plus } from 'lucide-react'
import { Button } from '#/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import { useAddLead } from '#/hooks/use-add-lead'
import { t } from '#/lib/i18n'
import { cn } from '#/lib/utils'

const OPTIONS = [
  { mode: 'voice', label: t.leadForm.byVoice, icon: Mic },
  { mode: 'manual', label: t.leadForm.byHand, icon: PencilLine },
] as const

// The « + » opens into floating pills, one per way to add a lead.
// fab = the round button on phones; sidebar = the wide one on computers.
// Coral only on the dashboard, where adding a lead is the main action.
export function AddLeadMenu({ placement }: { placement: 'fab' | 'sidebar' }) {
  const [open, setOpen] = useState(false)
  const picked = useRef(false)
  const { pathname } = useLocation()
  const addLead = useAddLead()
  const fab = placement === 'fab'
  const variant = pathname === '/' ? 'default' : 'strong'
  const plus = (
    <Plus
      className={cn(
        'transition-transform duration-200 motion-reduce:transition-none',
        fab ? 'size-7' : 'size-4',
        open && 'rotate-45',
      )}
      aria-hidden="true"
    />
  )

  return (
    <>
      {/* Fades the page so the pills stand out. */}
      {open && (
        <div
          aria-hidden="true"
          className="bg-background/80 animate-in fade-in fixed inset-0 z-30"
        />
      )}
      <DropdownMenu open={open} onOpenChange={setOpen}>
        <DropdownMenuTrigger asChild>
          {fab ? (
            <Button
              variant={variant}
              size="icon"
              aria-label={t.leadForm.add}
              className="fixed right-5 bottom-5 z-40 size-14 rounded-2xl shadow-lg md:hidden"
            >
              {plus}
            </Button>
          ) : (
            <Button
              variant={variant}
              className="relative z-40 h-10 w-full gap-2"
            >
              {plus}
              {t.leadForm.add}
            </Button>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent
          side={fab ? 'top' : 'bottom'}
          align={fab ? 'end' : 'start'}
          // The panel takes the focus; the button must not take it back.
          onCloseAutoFocus={(event) => {
            if (picked.current) event.preventDefault()
            picked.current = false
          }}
          sideOffset={fab ? 14 : 8}
          className={cn(
            'flex flex-col gap-2 overflow-visible border-0 bg-transparent p-0 shadow-none',
            fab
              ? 'items-end md:hidden'
              : 'w-(--radix-dropdown-menu-trigger-width)',
          )}
        >
          {OPTIONS.map(({ mode, label, icon: Icon }, index) => (
            <DropdownMenuItem
              key={mode}
              onSelect={() => {
                picked.current = true
                addLead.open(mode)
              }}
              // The pill nearest to the button comes out first.
              style={{
                animationDelay: `${(fab ? OPTIONS.length - 1 - index : index) * 40}ms`,
              }}
              className={cn(
                'bg-popover animate-in fade-in fill-mode-backwards cursor-pointer gap-3 rounded-full border font-semibold shadow-md duration-200 motion-reduce:animate-none',
                fab
                  ? 'slide-in-from-bottom-3 h-14 pr-6 pl-2 text-base'
                  : 'slide-in-from-top-2 h-12 pr-4 pl-1.5',
              )}
            >
              <span className="bg-secondary text-secondary-foreground flex size-9 items-center justify-center rounded-full">
                <Icon className="size-4.5 text-current" aria-hidden="true" />
              </span>
              {label}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  )
}
