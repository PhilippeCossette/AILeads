import { useQuery } from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'
import { FormAlert } from '#/components/form/form-alert'
import { PageSection } from '#/components/page-section'
import { Button } from '#/components/ui/button'
import { t } from '#/lib/i18n'
import { meQuery, phoneNumberQuery } from '#/lib/queries'

export const Route = createFileRoute('/_authed/')({ component: Dashboard })

function Dashboard() {
  const me = useQuery(meQuery)

  if (me.isPending) return <p className="text-sm">{t.common.loading}</p>
  if (me.isError) return <FormAlert>{t.common.serverError}</FormAlert>

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold">
          {t.dashboard.hello(me.data.name)}
        </h1>
        {me.data.organization && (
          <p className="text-muted-foreground">
            {t.dashboard.business(me.data.organization.name)}
          </p>
        )}
      </div>
      <SetupCard />
      <p className="text-sm">{t.dashboard.comingSoon}</p>
    </div>
  )
}

// Shown until the number is bought and the alert cell is verified.
function SetupCard() {
  const settings = useQuery(phoneNumberQuery)
  if (!settings.data) return null // loading/error: the /phone page handles it

  const message = !settings.data.phoneNumber
    ? t.dashboard.setupNoNumber
    : !settings.data.alertPhone?.verified
      ? t.dashboard.setupNoAlertPhone
      : null
  if (!message) return null

  return (
    <PageSection title={t.dashboard.setupTitle} description={message}>
      <Button asChild className="self-start">
        <Link to="/phone">{t.dashboard.setupCta}</Link>
      </Button>
    </PageSection>
  )
}
