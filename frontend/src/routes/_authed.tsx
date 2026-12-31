import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Outlet,
  createFileRoute,
  redirect,
  useLocation,
  useNavigate,
} from '@tanstack/react-router'
import type { MeResponse } from 'backend/src/contracts/me'
import { AppSidebar } from '#/components/app-sidebar'
import { BrandLogo } from '#/components/brand-logo'
import { AddLeadMenu } from '#/components/leads/add-lead-menu'
import { AddLeadPanel } from '#/components/leads/add-lead-panel'
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from '#/components/ui/sidebar'
import { TooltipProvider } from '#/components/ui/tooltip'
import { parseAddLeadSearch } from '#/lib/add-lead'
import { isUnauthorized } from '#/lib/api'
import { authClient } from '#/lib/auth-client'
import { meQuery } from '#/lib/queries'
import { cn } from '#/lib/utils'

// Guard for every logged-in page: no session → /auth; setup wizard not
// finished → /onboarding.
export const Route = createFileRoute('/_authed')({
  ssr: false, // the session cookie is only visible from the browser
  validateSearch: parseAddLeadSearch, // ?add=voice opens the new-lead panel
  beforeLoad: async ({ context, location }) => {
    const me = await context.queryClient
      .ensureQueryData(meQuery)
      .catch((err: unknown) => {
        if (isUnauthorized(err)) {
          // Come back here after login (e.g. a lead link from an SMS).
          throw redirect({
            to: '/auth',
            search: { mode: 'login', redirect: location.href },
          })
        }
        throw err
      })
    const inWizard = location.pathname.startsWith('/onboarding')
    if (!me.organization?.onboardingCompleted && !inWizard) {
      throw redirect({ to: '/onboarding' })
    }
    return { me }
  },
  component: AuthedLayout,
})

function AuthedLayout() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data: me } = useQuery(meQuery)

  async function signOut() {
    await authClient.signOut()
    queryClient.clear()
    await navigate({ to: '/auth', search: { mode: 'login' } })
  }

  // The wizard has its own full-screen layout.
  if (pathname.startsWith('/onboarding') || !me) return <Outlet />

  return (
    <AppShell me={me} pathname={pathname} onSignOut={() => void signOut()} />
  )
}

function AppShell({
  me,
  pathname,
  onSignOut,
}: {
  me: MeResponse
  pathname: string
  onSignOut: () => void
}) {
  const { add } = Route.useSearch()
  // The dashboard table uses the full width; the other pages lay their
  // panels out in two columns.
  const width = pathname === '/' ? 'max-w-6xl' : 'max-w-5xl'
  return (
    <TooltipProvider>
      <SidebarProvider>
        <AppSidebar me={me} onSignOut={onSignOut} />
        <SidebarInset className="bg-background min-w-0">
          {/* Phones: a slim bar to open the menu. */}
          <header className="bg-background/85 sticky top-0 z-30 flex h-14 items-center gap-3 border-b px-4 backdrop-blur md:hidden">
            <SidebarTrigger className="-ml-1 size-9" />
            <BrandLogo />
          </header>
          <div
            className={cn('mx-auto w-full p-4 pb-28 sm:p-8 md:pb-12', width)}
          >
            <Outlet />
          </div>
        </SidebarInset>
        <AddLeadMenu placement="fab" />
        <AddLeadPanel mode={add} />
      </SidebarProvider>
    </TooltipProvider>
  )
}
