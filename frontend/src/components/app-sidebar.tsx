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
  Store,
} from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { BrandLogo } from '#/components/brand-logo'
import { ThemeSwitch } from '#/components/theme-switch'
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
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '#/components/ui/sidebar'
import { t } from '#/lib/i18n'
import { initials } from '#/lib/initials'
import { LEADS_REFETCH_MS, leadSummaryQuery } from '#/lib/queries'

const NAV = [
  { to: '/', label: t.nav.dashboard, icon: LayoutDashboard },
  { to: '/business', label: t.nav.business, icon: Store },
  { to: '/phone', label: t.nav.phone, icon: Phone },
  { to: '/settings', label: t.nav.settings, icon: Settings },
] as const

function isActive(pathname: string, to: string) {
  // A lead's page belongs to the dashboard; the new-lead form doesn't.
  if (to === '/') {
    return (
      pathname === '/' ||
      (pathname.startsWith('/leads/') && pathname !== '/leads/new')
    )
  }
  return pathname.startsWith(to)
}

type Props = { me: MeResponse; onSignOut: () => void }

export function AppSidebar({ me, onSignOut }: Props) {
  const { pathname } = useLocation()
  const { setOpenMobile } = useSidebar()
  // Polled so the badge shows new leads on every page.
  const summary = useQuery({
    ...leadSummaryQuery,
    refetchInterval: LEADS_REFETCH_MS,
  })
  const newCount = summary.data?.byStatus.new ?? 0
  // On phones the sidebar is a sheet: close it once a page is picked.
  const close = () => setOpenMobile(false)

  return (
    <Sidebar>
      <SidebarHeader className="gap-4 p-4">
        <Link
          to="/"
          onClick={close}
          className="flex flex-col items-start gap-2 no-underline"
        >
          <BrandLogo className="h-7" />
          <span className="text-muted-foreground max-w-full truncate text-xs">
            {me.organization?.name}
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
                    className="text-sidebar-foreground hover:text-sidebar-foreground data-[active=true]:bg-card data-[active=true]:text-foreground data-[active=true]:font-semibold data-[active=true]:shadow-xs h-10 font-medium"
                  >
                    <Link to={to} onClick={close} className="no-underline">
                      <Icon />
                      <span>{label}</span>
                      {to === '/' && <NewLeadsBadge count={newCount} />}
                    </Link>
                  </SidebarMenuButton>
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

// Pops in when a new lead arrives; the dot pulses until they're seen.
function NewLeadsBadge({ count }: { count: number }) {
  const reduceMotion = useReducedMotion()
  return (
    <AnimatePresence initial={false}>
      {count > 0 && (
        <motion.span
          key="badge"
          initial={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={reduceMotion ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
          transition={{ type: 'spring', stiffness: 500, damping: 28 }}
          className="bg-warning text-warning-foreground ml-auto flex h-5 items-center gap-1.5 rounded-full pr-2 pl-1.5 text-[11px] font-semibold tabular-nums shadow-sm"
        >
          <span className="relative flex size-1.5" aria-hidden="true">
            <span className="bg-warning-foreground absolute inline-flex size-full animate-ping rounded-full opacity-75 motion-reduce:hidden" />
            <span className="bg-warning-foreground relative inline-flex size-1.5 rounded-full" />
          </span>
          <motion.span
            key={count}
            initial={reduceMotion ? false : { y: -6, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
          >
            {count}
          </motion.span>
          <span className="sr-only"> {t.nav.newLeads(count)}</span>
        </motion.span>
      )}
    </AnimatePresence>
  )
}

// Coral only on the dashboard, where adding a lead is the main action.
// Other pages keep coral for their own main action.
function NewLeadButton({ onPick }: { onPick: () => void }) {
  const { pathname } = useLocation()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant={pathname === '/' ? 'default' : 'strong'}
          className="h-10 w-full gap-2"
        >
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
            <AvatarFallback className="bg-secondary text-secondary-foreground text-xs font-semibold">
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
        <ThemeSwitch />
        <DropdownMenuSeparator />
        <DropdownMenuItem className="py-2.5" onSelect={onSignOut}>
          <LogOut /> {t.nav.signOut}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
