import { Link } from '@tanstack/react-router'
import type { MeResponse } from 'backend/src/contracts/me'
import {
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Phone,
  Settings,
} from 'lucide-react'
import { Avatar, AvatarFallback } from '#/components/ui/avatar'
import { Button } from '#/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import { t } from '#/lib/i18n'
import { initials } from '#/lib/initials'

const NAV = [
  { to: '/', label: t.nav.dashboard, icon: LayoutDashboard },
  { to: '/phone', label: t.nav.phone, icon: Phone },
  { to: '/settings', label: t.nav.settings, icon: Settings },
] as const

type Props = { me: MeResponse | undefined; onSignOut: () => void }

// Wide screens show the page links in the bar; phones have them in the
// profile menu, plus a shortcut to the leads.
export function AppHeader({ me, onSignOut }: Props) {
  const hasBusiness = Boolean(me?.organization)
  return (
    <header className="bg-background/90 sticky top-0 z-30 flex h-14 items-center gap-6 border-b px-4 backdrop-blur sm:px-6">
      <Link
        to="/"
        className="text-foreground hover:text-foreground text-lg font-bold tracking-tight"
      >
        {t.common.appName}
      </Link>
      {hasBusiness && (
        <nav
          aria-label={t.nav.main}
          className="hidden items-center gap-1 md:flex"
        >
          {NAV.map(({ to, label }) => (
            <Button key={to} variant="ghost" size="sm" asChild>
              <Link
                to={to}
                className="text-muted-foreground data-[status=active]:bg-accent data-[status=active]:text-foreground"
              >
                {label}
              </Link>
            </Button>
          ))}
        </nav>
      )}
      <div className="ml-auto flex items-center gap-1">
        {hasBusiness && (
          <Button
            variant="ghost"
            size="icon"
            className="size-10 rounded-full md:hidden"
            asChild
          >
            <Link
              to="/"
              aria-label={t.nav.leads}
              className="text-muted-foreground data-[status=active]:text-foreground"
            >
              <ClipboardList className="size-5" />
            </Link>
          </Button>
        )}
        {me && <ProfileMenu me={me} onSignOut={onSignOut} />}
      </div>
    </header>
  )
}

function ProfileMenu({
  me,
  onSignOut,
}: {
  me: MeResponse
  onSignOut: () => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t.nav.profile}
          className="size-10 rounded-full"
        >
          <Avatar className="size-9">
            <AvatarFallback className="bg-primary text-primary-foreground font-semibold">
              {initials(me.name)}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-64">
        <DropdownMenuLabel className="font-normal">
          <p className="truncate font-semibold">{me.name}</p>
          <p className="text-muted-foreground truncate text-xs">{me.email}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {me.organization && (
          <div className="md:hidden">
            <DropdownMenuGroup>
              {NAV.map(({ to, label, icon: Icon }) => (
                <DropdownMenuItem key={to} asChild>
                  <Link
                    to={to}
                    className="text-foreground data-[status=active]:bg-accent py-2.5 data-[status=active]:font-medium"
                  >
                    <Icon /> {label}
                  </Link>
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
          </div>
        )}
        <DropdownMenuItem className="py-2.5" onSelect={onSignOut}>
          <LogOut /> {t.nav.signOut}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
