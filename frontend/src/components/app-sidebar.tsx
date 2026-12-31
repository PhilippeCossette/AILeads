import { useQuery } from '@tanstack/react-query'
import { Link, useLocation } from '@tanstack/react-router'
import type { MeResponse } from 'backend/src/contracts/me'
import {
  ChevronsUpDown,
  LayoutDashboard,
  LogOut,
  Mic,
  Pencil,
  Phone,
  Plus,
  Settings,
} from 'lucide-react'
import { BrandMark } from '#/components/brand-logo'
import { Avatar, AvatarFallback } from '#/components/ui/avatar'
import { Button } from '#/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#/components/ui/dropdown-menu'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '#/components/ui/sidebar'
import { t } from '#/lib/i18n'
import { initials } from '#/lib/initials'
import { leadSummaryQuery } from '#/lib/queries'

const NAV = [
  { to: '/', label: t.nav.dashboard, icon: LayoutDashboard },
  { to: '/phone', label: t.nav.phone, icon: Phone },
  { to: '/settings', label: t.nav.settings, icon: Settings },
] as const

function isActive(pathname: string, to: string) {
  // The lead pages belong to the dashboard.
  if (to === '/') return pathname === '/' || pathname.startsWith('/leads')
  return pathname.startsWith(to)
}

type Props = { me: MeResponse; onSignOut: () => void }

export function AppSidebar({ me, onSignOut }: Props) {
  const { pathname } = useLocation()
  const { setOpenMobile } = useSidebar()
  const summary = useQuery(leadSummaryQuery)
  const newCount = summary.data?.byStatus.new ?? 0
  // On phones the sidebar is a sheet: close it once a page is picked.
  const close = () => setOpenMobile(false)

  return (
    <Sidebar>
      <SidebarHeader className="gap-4 p-4">
        <Link
          to="/"
          onClick={close}
          className="flex items-center gap-3 no-underline"
        >
          <BrandMark className="size-9" />
          <span className="flex min-w-0 flex-col">
            <span className="text-foreground truncate text-sm font-bold">
              {t.common.appName}
            </span>
            <span className="text-muted-foreground truncate text-xs">
              {me.organization?.name}
            </span>
          </span>
        </Link>
        <NewLeadButton onPick={close} />
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu aria-label={t.nav.main}>
              {NAV.map(({ to, label, icon: Icon }) => (
                <SidebarMenuItem key={to}>
                  <SidebarMenuButton
                    asChild
                    size="lg"
                    isActive={isActive(pathname, to)}
                    className="text-sidebar-foreground hover:text-sidebar-foreground data-[active=true]:text-primary h-10 font-medium"
                  >
                    <Link to={to} onClick={close} className="no-underline">
                      <Icon />
                      <span>{label}</span>
                    </Link>
                  </SidebarMenuButton>
                  {to === '/' && newCount > 0 && (
                    <SidebarMenuBadge className="bg-primary text-primary-foreground top-2.5 rounded-full px-1.5">
                      {newCount}
                    </SidebarMenuBadge>
                  )}
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="p-3">
        <ProfileMenu me={me} onSignOut={onSignOut} />
      </SidebarFooter>
    </Sidebar>
  )
}

function NewLeadButton({ onPick }: { onPick: () => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button className="h-10 w-full justify-start gap-2 shadow-sm">
          <Plus className="size-4" />
          {t.leadForm.add}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="w-(--radix-dropdown-menu-trigger-width)"
      >
        <DropdownMenuItem asChild className="py-2.5">
          <Link
            to="/leads/new"
            search={{ mode: 'voice' }}
            onClick={onPick}
            className="text-foreground"
          >
            <Mic /> {t.leadForm.byVoice}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="py-2.5">
          <Link to="/leads/new" onClick={onPick} className="text-foreground">
            <Pencil /> {t.leadForm.byHand}
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function ProfileMenu({ me, onSignOut }: Props) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <SidebarMenuButton
          size="lg"
          aria-label={t.nav.profile}
          className="data-[state=open]:bg-sidebar-accent h-12"
        >
          <Avatar className="size-8">
            <AvatarFallback className="bg-primary text-primary-foreground text-xs font-semibold">
              {initials(me.name)}
            </AvatarFallback>
          </Avatar>
          <span className="flex min-w-0 flex-1 flex-col text-left">
            <span className="truncate text-sm font-semibold">{me.name}</span>
            <span className="text-muted-foreground truncate text-xs">
              {me.email}
            </span>
          </span>
          <ChevronsUpDown className="text-muted-foreground size-4" />
        </SidebarMenuButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        side="top"
        align="start"
        className="w-(--radix-dropdown-menu-trigger-width) min-w-56"
      >
        <DropdownMenuLabel className="font-normal">
          <p className="truncate font-semibold">{me.name}</p>
          <p className="text-muted-foreground truncate text-xs">{me.email}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem className="py-2.5" onSelect={onSignOut}>
          <LogOut /> {t.nav.signOut}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
