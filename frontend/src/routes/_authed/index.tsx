import { useQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { FormAlert } from '#/components/form/form-alert'
import { t } from '#/lib/i18n'
import { meQuery } from '#/lib/queries'

export const Route = createFileRoute('/_authed/')({ component: Dashboard })

function Dashboard() {
  const me = useQuery(meQuery)

  if (me.isPending) return <p className="text-sm">{t.common.loading}</p>
  if (me.isError) return <FormAlert>{t.common.serverError}</FormAlert>

  return (
    <div className="flex flex-col gap-2">
      <h1 className="text-2xl font-bold">{t.dashboard.hello(me.data.name)}</h1>
      {me.data.organization && (
        <p className="text-muted-foreground">
          {t.dashboard.business(me.data.organization.name)}
        </p>
      )}
      <p className="mt-6 text-sm">{t.dashboard.comingSoon}</p>
    </div>
  )
}
