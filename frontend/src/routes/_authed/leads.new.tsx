import { useQueryClient } from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'
import { ArrowLeft, Mic, NotebookPen } from 'lucide-react'
import { toast } from 'sonner'
import { LeadForm } from '#/components/leads/lead-form'
import { PageHeader } from '#/components/page-header'
import { PageSection } from '#/components/page-section'
import { Button } from '#/components/ui/button'
import { createLead } from '#/lib/api'
import { toLeadInput } from '#/lib/forms/lead'
import { t } from '#/lib/i18n'
import { leadKeys, leadQuery } from '#/lib/queries'

// Opened from the « + » button. ?mode=voice adds the dictation box.
export const Route = createFileRoute('/_authed/leads/new')({
  validateSearch: (search: Record<string, unknown>): { mode?: 'voice' } =>
    search.mode === 'voice' ? { mode: 'voice' } : {},
  head: () => ({
    meta: [{ title: `${t.leadForm.title} · ${t.common.appName}` }],
  }),
  component: NewLeadPage,
})

function NewLeadPage() {
  const { mode } = Route.useSearch()
  const navigate = Route.useNavigate()
  const queryClient = useQueryClient()
  const voice = mode === 'voice'

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title={t.leadForm.title} description={t.leadForm.subtitle}>
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="text-muted-foreground hover:text-foreground mb-2 -ml-2 gap-2 self-start"
        >
          <Link to="/" className="no-underline">
            <ArrowLeft className="size-4" aria-hidden="true" />
            {t.lead.backToDashboard}
          </Link>
        </Button>
      </PageHeader>
      <PageSection
        title={voice ? t.leadForm.dictationTitle : t.lead.title}
        description={voice ? t.leadForm.dictationHint : undefined}
        icon={voice ? Mic : NotebookPen}
      >
        <LeadForm
          dictation={voice}
          onCancel={() => void navigate({ to: '/' })}
          onSubmit={async (values) => {
            const created = await createLead(toLeadInput(values))
            queryClient.setQueryData(leadQuery(created.id).queryKey, created)
            toast.success(t.leadForm.created)
            // Replaced, so « back » doesn't return to the filled form.
            await navigate({
              to: '/leads/$leadId',
              params: { leadId: created.id },
              replace: true,
            })
            await queryClient.invalidateQueries({ queryKey: leadKeys.all })
          }}
        />
      </PageSection>
    </div>
  )
}
