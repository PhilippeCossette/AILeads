import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Link,
  createFileRoute,
  useCanGoBack,
  useRouter,
} from '@tanstack/react-router'
import type { LeadResponse } from 'backend/src/contracts/lead'
import { toast } from 'sonner'
import { FormAlert } from '#/components/form/form-alert'
import { DeleteLeadDialog } from '#/components/leads/delete-lead-dialog'
import { LeadForm } from '#/components/leads/lead-form'
import { Transcript } from '#/components/leads/transcript'
import { LeadBadges } from '#/components/leads/lead-badges'
import { LeadStatusSelect } from '#/components/leads/lead-status-select'
import { PageSection } from '#/components/page-section'
import { Button } from '#/components/ui/button'
import { ApiError, leadVoicemailUrl, updateLead } from '#/lib/api'
import { toLeadChanges } from '#/lib/forms/lead'
import { t } from '#/lib/i18n'
import { formatPhoneNumber, telHref } from '#/lib/phone'
import { leadKeys, leadQuery } from '#/lib/queries'

// Opened from the lead summary SMS (mobile first).
export const Route = createFileRoute('/_authed/leads/$leadId')({
  head: () => ({
    meta: [{ title: `${t.lead.title} · ${t.common.appName}` }],
  }),
  component: LeadPage,
})

const dateFormat = new Intl.DateTimeFormat('fr-CA', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'America/Toronto',
})

function LeadPage() {
  const { leadId } = Route.useParams()
  const lead = useQuery({ ...leadQuery(leadId), retry: false })

  return (
    <div className="flex flex-col gap-6">
      <BackLink />
      {lead.isPending ? (
        <p className="text-sm">{t.common.loading}</p>
      ) : lead.isError ? (
        <FormAlert>
          {lead.error instanceof ApiError &&
          (lead.error.status === 404 || lead.error.status === 400)
            ? t.lead.notFound
            : t.lead.loadError}
        </FormAlert>
      ) : (
        <LeadDetails lead={lead.data} />
      )}
    </div>
  )
}

// Back to the dashboard as it was (filter, search, scroll) when opened from
// it; a plain link when opened from the summary SMS.
function BackLink() {
  const router = useRouter()
  const canGoBack = useCanGoBack()
  const className = 'text-muted-foreground self-start text-sm underline'
  if (!canGoBack) {
    return (
      <Link to="/" className={className}>
        {t.lead.backToDashboard}
      </Link>
    )
  }
  return (
    <button
      type="button"
      className={className}
      onClick={() => router.history.back()}
    >
      {t.lead.backToDashboard}
    </button>
  )
}

function LeadDetails({ lead }: { lead: LeadResponse }) {
  const [editing, setEditing] = useState(false)
  const createdOn = dateFormat.format(new Date(lead.createdAt))
  const manual = lead.source === 'manual'
  const name = lead.callerName ?? formatPhoneNumber(lead.callerPhone)
  const rows = [
    { label: t.lead.name, value: lead.callerName },
    { label: t.lead.area, value: lead.address },
    { label: t.lead.job, value: lead.jobDescription },
    { label: t.lead.callback, value: lead.callbackTime },
  ]

  return (
    <>
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-bold">{name}</h1>
          <LeadBadges {...lead} />
        </div>
        <p className="text-muted-foreground text-sm">
          {manual ? t.lead.addedOn(createdOn) : t.lead.receivedOn(createdOn)}
        </p>
        <Button asChild size="lg" className="mt-2 self-start">
          <a href={telHref(lead.callerPhone)}>
            {t.lead.call} {formatPhoneNumber(lead.callerPhone)}
          </a>
        </Button>
        <div className="mt-2">
          <LeadStatusSelect leadId={lead.id} status={lead.status} />
        </div>
      </div>

      {editing ? (
        <EditLead lead={lead} onClose={() => setEditing(false)} />
      ) : (
        <PageSection title={t.lead.title}>
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-[auto_1fr] sm:gap-x-6">
            {rows.map((row) => (
              <div key={row.label} className="contents">
                <dt className="text-muted-foreground text-sm">{row.label}</dt>
                <dd>{row.value ?? t.lead.notGiven}</dd>
              </div>
            ))}
          </dl>
          <Button
            variant="outline"
            className="self-start"
            onClick={() => setEditing(true)}
          >
            {t.lead.edit}
          </Button>
        </PageSection>
      )}

      {lead.hasVoicemail && (
        <PageSection
          title={t.lead.voicemail}
          description={
            lead.voicemailDurationSeconds === null
              ? undefined
              : t.lead.voicemailDuration(lead.voicemailDurationSeconds)
          }
        >
          {/* The session cookie goes with the request; the backend checks the organization. */}
          <audio
            controls
            preload="metadata"
            src={leadVoicemailUrl(lead.id)}
            className="w-full"
          />
          {lead.voicemailTranscript && (
            <Transcript text={lead.voicemailTranscript} />
          )}
        </PageSection>
      )}

      {/* A lead he added himself has no conversation. */}
      {!manual && (
        <PageSection title={t.lead.conversation}>
          {lead.messages.length === 0 ? (
            <p className="text-muted-foreground text-sm">{t.lead.noMessages}</p>
          ) : (
            <ol className="flex flex-col gap-3">
              {lead.messages.map((message, index) => (
                <li
                  key={`${message.createdAt}-${index}`}
                  className={
                    message.direction === 'inbound'
                      ? 'bg-muted mr-8 rounded-lg p-3'
                      : 'bg-primary text-primary-foreground ml-8 rounded-lg p-3'
                  }
                >
                  <span className="block text-xs opacity-70">
                    {message.direction === 'inbound'
                      ? t.lead.fromCaller
                      : t.lead.fromAssistant}
                  </span>
                  <span className="whitespace-pre-line">{message.body}</span>
                </li>
              ))}
            </ol>
          )}
        </PageSection>
      )}

      <DeleteLeadDialog leadId={lead.id} />
    </>
  )
}

function EditLead({
  lead,
  onClose,
}: {
  lead: LeadResponse
  onClose: () => void
}) {
  const queryClient = useQueryClient()
  return (
    <PageSection title={t.lead.editTitle}>
      <LeadForm
        lead={lead}
        onCancel={onClose}
        onSubmit={async (values) => {
          const updated = await updateLead(lead.id, toLeadChanges(values, lead))
          queryClient.setQueryData(leadQuery(lead.id).queryKey, updated)
          toast.success(t.lead.updated)
          onClose()
          await queryClient.invalidateQueries({ queryKey: leadKeys.lists })
        }}
      />
    </PageSection>
  )
}
