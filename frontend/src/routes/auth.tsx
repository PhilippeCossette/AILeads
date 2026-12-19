import { createFileRoute } from '@tanstack/react-router'
import { AuthForm } from '#/components/auth/auth-form'
import type { AuthMode } from '#/components/auth/auth-form'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '#/components/ui/card'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '#/components/ui/tabs'
import { t } from '#/lib/i18n'

export const Route = createFileRoute('/auth')({
  // ?mode=signup opens the sign-up tab, so links can target either one.
  validateSearch: (search: Record<string, unknown>): { mode: AuthMode } => ({
    mode: search.mode === 'signup' ? 'signup' : 'login',
  }),
  head: () => ({
    meta: [{ title: `${t.auth.tabs.login} · ${t.common.appName}` }],
  }),
  component: AuthPage,
})

function AuthPage() {
  const { mode } = Route.useSearch()
  const navigate = Route.useNavigate()

  return (
    <main className="flex min-h-svh items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>{t.auth.title}</CardTitle>
          <CardDescription>{t.auth.subtitle}</CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs
            value={mode}
            onValueChange={(value) =>
              navigate({
                search: { mode: value === 'signup' ? 'signup' : 'login' },
                replace: true,
              })
            }
          >
            <TabsList className="mb-4 grid w-full grid-cols-2">
              <TabsTrigger value="login">{t.auth.tabs.login}</TabsTrigger>
              <TabsTrigger value="signup">{t.auth.tabs.signup}</TabsTrigger>
            </TabsList>
            <TabsContent value="login">
              <AuthForm mode="login" />
            </TabsContent>
            <TabsContent value="signup">
              <AuthForm mode="signup" />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </main>
  )
}
