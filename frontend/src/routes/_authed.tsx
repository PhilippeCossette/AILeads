import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Link,
  Outlet,
  createFileRoute,
  redirect,
  useNavigate,
} from '@tanstack/react-router'
import { Button } from '#/components/ui/button'
import { isUnauthorized } from '#/lib/api'
import { authClient } from '#/lib/auth-client'
import { t } from '#/lib/i18n'
import { meQuery } from '#/lib/queries'

// Guard for every logged-in page: no session → /auth; no business yet → /onboarding.
export const Route = createFileRoute('/_authed')({
  ssr: false, // the session cookie is only visible from the browser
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
    if (!me.organization && location.pathname !== '/onboarding') {
      throw redirect({ to: '/onboarding' })
    }
    return { me }
  },
  component: AuthedLayout,
})

function AuthedLayout() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data: me } = useQuery(meQuery)

  async function signOut() {
    await authClient.signOut()
    queryClient.clear()
    await navigate({ to: '/auth', search: { mode: 'login' } })
  }

  return (
    <div className="min-h-svh">
      <header className="flex items-center justify-between gap-4 border-b px-4 py-3">
        <span className="font-semibold">{t.common.appName}</span>
        <nav className="flex items-center gap-2">
          {me?.organization && (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/">{t.nav.dashboard}</Link>
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/phone">{t.nav.phone}</Link>
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/settings">{t.nav.settings}</Link>
              </Button>
            </>
          )}
          <Button variant="outline" size="sm" onClick={signOut}>
            {t.nav.signOut}
          </Button>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-3xl p-4 sm:p-8">
        <Outlet />
      </main>
    </div>
  )
}
