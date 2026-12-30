import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Outlet,
  createFileRoute,
  redirect,
  useLocation,
  useNavigate,
} from '@tanstack/react-router'
import { AddLeadButton } from '#/components/add-lead-button'
import { AppHeader } from '#/components/app-header'
import { isUnauthorized } from '#/lib/api'
import { authClient } from '#/lib/auth-client'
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

// Pages where the « + » button would be in the way.
const WITHOUT_ADD_BUTTON = ['/onboarding', '/leads/new']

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

  const showAddButton =
    Boolean(me?.organization) && !WITHOUT_ADD_BUTTON.includes(pathname)

  return (
    <div className="min-h-svh">
      <AppHeader me={me} onSignOut={() => void signOut()} />
      <main className="mx-auto w-full max-w-3xl p-4 pb-28 sm:p-8 sm:pb-28">
        <Outlet />
      </main>
      {showAddButton && <AddLeadButton />}
    </div>
  )
}
