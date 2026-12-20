import { useEffect } from 'react'
import type { ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { toast } from 'sonner'
import { ChangeEmailForm } from '#/components/account/change-email-form'
import { ChangePasswordForm } from '#/components/account/change-password-form'
import { DeleteAccountDialog } from '#/components/account/delete-account-dialog'
import { NameForm } from '#/components/account/name-form'
import { FormAlert } from '#/components/form/form-alert'
import { OrganizationForm } from '#/components/organization/organization-form'
import { Card, CardContent, CardHeader, CardTitle } from '#/components/ui/card'
import { Separator } from '#/components/ui/separator'
import { updateOrganization } from '#/lib/api'
import { authErrorMessage } from '#/lib/auth-errors'
import { t } from '#/lib/i18n'
import { meQuery, organizationQuery } from '#/lib/queries'

type SettingsSearch = { emailChange?: true; error?: string }

export const Route = createFileRoute('/_authed/settings')({
  // Email-change links land here: ?emailChange=1 (+ &error=CODE if a link failed).
  validateSearch: (search: Record<string, unknown>): SettingsSearch => ({
    ...(search.emailChange ? { emailChange: true } : {}),
    ...(typeof search.error === 'string' ? { error: search.error } : {}),
  }),
  head: () => ({
    meta: [{ title: `${t.settings.title} · ${t.common.appName}` }],
  }),
  component: SettingsPage,
})

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">{children}</CardContent>
    </Card>
  )
}

// Email-change link result → toast, then clean the URL so a refresh doesn't repeat it.
function useEmailChangeToast() {
  const { emailChange, error } = Route.useSearch()
  const navigate = Route.useNavigate()

  useEffect(() => {
    if (!emailChange && !error) return
    // Fixed id: a double effect run (React strict mode) shows a single toast.
    if (error) {
      toast.error(authErrorMessage({ code: error }), { id: 'email-change' })
    } else {
      toast.success(t.settings.emailChangeStep, {
        id: 'email-change',
        duration: 10_000,
      })
    }
    void navigate({ search: {}, replace: true })
  }, [emailChange, error, navigate])
}

function SettingsPage() {
  const me = useQuery(meQuery)
  useEmailChangeToast()

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">{t.settings.title}</h1>

      <Section title={t.settings.account}>
        {me.isPending ? (
          <p className="text-sm">{t.common.loading}</p>
        ) : me.isError ? (
          <FormAlert>{t.common.serverError}</FormAlert>
        ) : (
          <>
            <NameForm name={me.data.name} />
            <Separator />
            <ChangeEmailForm currentEmail={me.data.email} />
            <Separator />
            <ChangePasswordForm />
          </>
        )}
      </Section>

      <Section title={t.settings.business}>
        <BusinessSettings />
      </Section>

      <Section title={t.settings.danger}>
        <p className="text-muted-foreground text-sm">
          {t.settings.deleteDescription}
        </p>
        <DeleteAccountDialog />
      </Section>
    </div>
  )
}

function BusinessSettings() {
  const queryClient = useQueryClient()
  const org = useQuery(organizationQuery)

  if (org.isPending) return <p className="text-sm">{t.common.loading}</p>
  if (org.isError) return <FormAlert>{t.common.serverError}</FormAlert>

  return (
    <OrganizationForm
      key={org.data.id}
      initial={org.data}
      submitLabel={t.common.save}
      onSubmit={async (input) => {
        const updated = await updateOrganization(input)
        queryClient.setQueryData(organizationQuery.queryKey, updated)
        await queryClient.invalidateQueries({ queryKey: meQuery.queryKey })
        toast.success(t.common.saved)
      }}
    />
  )
}
