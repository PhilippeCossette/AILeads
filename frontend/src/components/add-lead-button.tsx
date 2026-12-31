import { Link, useLocation } from '@tanstack/react-router'
import { Mic, Pencil, Plus } from 'lucide-react'
import { Button } from '#/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import { t } from '#/lib/i18n'

// Floating « + » on phones. Wide screens have the button in the sidebar.
// Coral only on the dashboard, like the sidebar button.
export function AddLeadButton() {
  const { pathname } = useLocation()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant={pathname === '/' ? 'default' : 'strong'}
          size="icon"
          aria-label={t.leadForm.add}
          className="fixed right-5 bottom-5 z-40 size-14 rounded-full shadow-md md:hidden"
        >
          <Plus className="size-7" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="end" sideOffset={10}>
        <DropdownMenuItem asChild className="px-3 py-3 text-base">
          <Link
            to="/leads/new"
            search={{ mode: 'voice' }}
            className="text-foreground"
          >
            <Mic /> {t.leadForm.byVoice}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="px-3 py-3 text-base">
          <Link to="/leads/new" className="text-foreground">
            <Pencil /> {t.leadForm.byHand}
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
