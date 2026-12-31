import { createFileRoute, redirect } from '@tanstack/react-router'
import { AuthLayout } from '#/components/auth/auth-layout'
import { LoginForm } from '#/components/auth/login-form'
import { MobileWelcome } from '#/components/auth/mobile-welcome'
import type { AuthMode } from '#/components/auth/mobile-welcome'
import { SignupForm } from '#/components/auth/signup-form'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '#/components/ui/tabs'
import { useIsMobile } from '#/hooks/use-mobile'
import { t } from '#/lib/i18n'
import { meQuery } from '#/lib/queries'
import { safeRedirectPath } from '#/lib/redirect'

const TAB_CLASS = 'data-[state=active]:bg-card dark:data-[state=active]:bg-card'

type AuthSearch = { mode: AuthMode; redirect?: string }

export const Route = createFileRoute('/auth')({
  ssr: false, // the session cookie is only visible from the browser
  // ?mode=signup opens the sign-up tab, so links can target either one.
  // ?redirect=/leads/… is where to go after login (same-site paths only).
  validateSearch: (search: Record<string, unknown>): AuthSearch => {
    const redirectTo = safeRedirectPath(search.redirect)
    return {
      mode: search.mode === 'signup' ? 'signup' : 'login',
      ...(redirectTo ? { redirect: redirectTo } : {}),
    }
  },
  beforeLoad: async ({ context, search }) => {
    const me = await context.queryClient
      .ensureQueryData(meQuery)
      .catch(() => null)
    if (me) throw redirect({ href: search.redirect ?? '/' })
  },
  head: () => ({
    meta: [{ title: `${t.auth.tabs.login} · ${t.common.appName}` }],
  }),
  component: AuthPage,
})

function AuthPage() {
  const { mode, redirect: redirectTo } = Route.useSearch()
  const navigate = Route.useNavigate()

  const isMobile = useIsMobile()

  const setMode = (next: AuthMode) =>
    navigate({ search: (prev) => ({ ...prev, mode: next }), replace: true })

  const forms = (
    <Tabs
      value={mode}
      onValueChange={(value) =>
        setMode(value === 'signup' ? 'signup' : 'login')
      }
    >
      <TabsList className="mb-6 grid h-10 w-full grid-cols-2">
        <TabsTrigger value="login" className={TAB_CLASS}>
          {t.auth.tabs.login}
        </TabsTrigger>
        <TabsTrigger value="signup" className={TAB_CLASS}>
          {t.auth.tabs.signup}
        </TabsTrigger>
      </TabsList>
      <TabsContent value="login">
        <LoginForm redirectTo={redirectTo} />
      </TabsContent>
      <TabsContent value="signup">
        <SignupForm />
      </TabsContent>
    </Tabs>
  )

  // Only one copy of the forms at a time. CSS also hides each layout at the
  // wrong size, so the other one never shows while the page loads.
  return (
    <>
      <MobileWelcome isMobile={isMobile} onMode={setMode}>
        {forms}
      </MobileWelcome>
      {!isMobile && (
        <div className="max-md:hidden">
          <AuthLayout
            title={t.auth.title}
            description={t.auth.subtitle}
            illustration="connexion"
            beside
          >
            {forms}
          </AuthLayout>
        </div>
      )}
    </>
  )
}
