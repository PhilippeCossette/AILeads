import { Link, createFileRoute } from '@tanstack/react-router'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '#/components/ui/button'
import { ApiError, getMe } from '#/lib/api'
import { authClient } from '#/lib/auth-client'
import { t } from '#/lib/i18n'

export const Route = createFileRoute('/')({ component: Home })

function Home() {
  const queryClient = useQueryClient()
  const me = useQuery({ queryKey: ['me'], queryFn: getMe, retry: false })

  async function signOut() {
    await authClient.signOut()
    await queryClient.invalidateQueries({ queryKey: ['me'] })
  }

  const loggedOut = me.error instanceof ApiError && me.error.status === 401

  return (
    <main className="flex flex-col gap-4 p-8">
      <h1 className="text-3xl font-bold">{t.common.appName}</h1>
      {me.isPending ? (
        <p className="text-sm">{t.common.loading}</p>
      ) : loggedOut ? (
        <div className="flex flex-col items-start gap-2">
          <p className="text-sm">{t.home.loggedOut}</p>
          <Button asChild>
            <Link to="/auth" search={{ mode: 'login' }}>
              {t.home.goToAuth}
            </Link>
          </Button>
        </div>
      ) : me.isError ? (
        <p role="alert" className="text-destructive text-sm">
          {t.home.error}
        </p>
      ) : (
        <div className="flex flex-col items-start gap-2">
          <p className="text-sm">{t.home.loggedInAs(me.data.name)}</p>
          <Button variant="outline" onClick={signOut}>
            {t.home.signOut}
          </Button>
        </div>
      )}
    </main>
  )
}
