import { useEffect, useId } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import type { PhoneSetup } from 'backend/src/contracts/organization'
import {
  BellRing,
  Building2,
  Smartphone,
  TriangleAlert,
  UserRound,
} from 'lucide-react'
import { toast } from 'sonner'
import { ChangeEmailForm } from '#/components/account/change-email-form'
import { ChangePasswordForm } from '#/components/account/change-password-form'
import { DeleteAccountDialog } from '#/components/account/delete-account-dialog'
import { NameForm } from '#/components/account/name-form'
import { FormAlert } from '#/components/form/form-alert'
import { OrganizationForm } from '#/components/organization/organization-form'
import { PageHeader } from '#/components/page-header'
import { PageSection } from '#/components/page-section'
import { PhoneSetupChoice } from '#/components/phone/phone-setup-choice'
import { Label } from '#/components/ui/label'
import { Separator } from '#/components/ui/separator'
import { Skeleton } from '#/components/ui/skeleton'
import { Switch } from '#/components/ui/switch'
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
      <PageHeader title={t.settings.title} description={t.settings.subtitle} />

      <PageSection title={t.settings.account} icon={UserRound}>
        {me.isPending ? (
          <SectionSkeleton />
        ) : me.isError ? (
          <FormAlert>{t.common.serverError}</FormAlert>
        ) : (
          <div className="grid gap-6 lg:grid-cols-2 lg:gap-10">
            <div className="flex flex-col gap-6">
              <NameForm name={me.data.name} />
              <Separator />
              <ChangeEmailForm currentEmail={me.data.email} />
            </div>
            <Separator className="lg:hidden" />
            <ChangePasswordForm />
          </div>
        )}
      </PageSection>

      <PageSection title={t.settings.business} icon={Building2}>
        <BusinessSettings />
      </PageSection>

      <PageSection
        title={t.phoneSetup.sectionTitle}
        icon={Smartphone}
        description={t.phoneSetup.sectionDescription}
      >
        <PhoneSetupSettings />
      </PageSection>

      <div className="grid gap-6 lg:grid-cols-2">
        <PageSection
          title={t.settings.reminder}
          icon={BellRing}
          description={t.settings.reminderDescription}
        >
          <DailyReminderSwitch />
        </PageSection>

        <PageSection
          title={t.settings.danger}
          icon={TriangleAlert}
          tone="danger"
        >
          <p className="text-muted-foreground text-sm">
            {t.settings.deleteDescription}
          </p>
          <DeleteAccountDialog />
        </PageSection>
      </div>
    </div>
  )
}

function DailyReminderSwitch() {
  const id = useId()
  const queryClient = useQueryClient()
  const org = useQuery(organizationQuery)
  const mutation = useMutation({
    mutationFn: (dailyReminder: boolean) =>
      updateOrganization({ dailyReminder }),
    onSuccess: (updated) => {
      queryClient.setQueryData(organizationQuery.queryKey, updated)
      toast.success(t.common.saved)
    },
    onError: () => toast.error(t.settings.reminderError),
  })

  if (org.isPending) return <SectionSkeleton />
  if (org.isError) return <FormAlert>{t.common.serverError}</FormAlert>

  return (
    <div className="flex items-center gap-3">
      <Switch
        id={id}
        checked={
          mutation.isPending ? mutation.variables : org.data.dailyReminder
        }
        disabled={mutation.isPending}
        onCheckedChange={(checked) => mutation.mutate(checked)}
      />
      <Label htmlFor={id}>{t.settings.reminderLabel}</Label>
    </div>
  )
}

// Saved on pick; the cards show the choice right away.
function PhoneSetupSettings() {
  const queryClient = useQueryClient()
  const org = useQuery(organizationQuery)
  const mutation = useMutation({
    mutationFn: (phoneSetup: PhoneSetup) => updateOrganization({ phoneSetup }),
    onSuccess: (updated) => {
      queryClient.setQueryData(organizationQuery.queryKey, updated)
      toast.success(t.phoneSetup.saved)
    },
    onError: () => toast.error(t.phoneSetup.error),
  })

  if (org.isPending) return <SectionSkeleton />
  if (org.isError) return <FormAlert>{t.common.serverError}</FormAlert>

  return (
    <PhoneSetupChoice
      value={mutation.isPending ? mutation.variables : org.data.phoneSetup}
      disabled={mutation.isPending}
      onChange={(next) => {
        if (next !== org.data.phoneSetup) mutation.mutate(next)
      }}
    />
  )
}

function BusinessSettings() {
  const queryClient = useQueryClient()
  const org = useQuery(organizationQuery)

  if (org.isPending) return <SectionSkeleton />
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

function SectionSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-busy="true">
      <span className="sr-only">{t.common.loading}</span>
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-9 w-full" />
    </div>
  )
}
