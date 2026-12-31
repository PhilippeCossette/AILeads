import { useState } from 'react'
import type { ReactNode } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Link,
  createFileRoute,
  useCanGoBack,
  useRouter,
} from '@tanstack/react-router'
import type { LeadResponse } from 'backend/src/contracts/lead'
import {
  ArrowLeft,
  Bot,
  CalendarClock,
  Clock,
  Gauge,
  MapPin,
  MessageCircleQuestion,
  MessageSquare,
  Pencil,
  Phone,
  Tag,
  TriangleAlert,
  User,
  Voicemail,
  Wrench,
} from 'lucide-react'
import { toast } from 'sonner'
import { FormAlert } from '#/components/form/form-alert'
import { DeleteLeadDialog } from '#/components/leads/delete-lead-dialog'
import { LeadAvatar } from '#/components/leads/lead-avatar'
import { LeadBadges } from '#/components/leads/lead-badges'
import { LeadForm } from '#/components/leads/lead-form'
import { LeadStatusSelect } from '#/components/leads/lead-status-select'
import { Transcript } from '#/components/leads/transcript'
import { Button } from '#/components/ui/button'
import { Skeleton } from '#/components/ui/skeleton'
import { ApiError, leadVoicemailUrl, updateLead } from '#/lib/api'
import { formatRelativeTime } from '#/lib/date'
import { toLeadChanges } from '#/lib/forms/lead'
import { t } from '#/lib/i18n'
import { formatPhoneNumber, telHref } from '#/lib/phone'
import { leadKeys, leadQuery, organizationQuery } from '#/lib/queries'
import { cn } from '#/lib/utils'

// Opened from the lead summary SMS (mobile first).
export const Route = createFileRoute('/_authed/leads/$leadId')({
  head: () => ({
    meta: [{ title: `${t.lead.title} · ${t.common.appName}` }],
  }),
  component: LeadPage,
})

// In the business's time zone, like the callback dates.
function formatDate(iso: string, timeZone: string) {
  return new Intl.DateTimeFormat('fr-CA', {
    dateStyle: 'long',
    timeStyle: 'short',
    timeZone,
  }).format(new Date(iso))
}

function LeadPage() {
  const { leadId } = Route.useParams()
  const lead = useQuery({ ...leadQuery(leadId), retry: false })

  return (
    <div className="flex flex-col gap-6">
      <BackLink />
      {lead.isPending ? (
        <LeadSkeleton />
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
  const content = (
    <>
      <ArrowLeft className="size-4" />
      {t.lead.back}
    </>
  )
  const className =
    'text-muted-foreground hover:text-foreground -ml-2 gap-2 self-start'
  if (!canGoBack) {
    return (
      <Button asChild variant="ghost" size="sm" className={className}>
        <Link
          to="/"
          aria-label={t.lead.backToDashboard}
          className="no-underline"
        >
          {content}
        </Link>
      </Button>
    )
  }
  return (
    <Button
      variant="ghost"
      size="sm"
      className={className}
      aria-label={t.lead.backToDashboard}
      onClick={() => router.history.back()}
    >
      {content}
    </Button>
  )
}

function LeadDetails({ lead }: { lead: LeadResponse }) {
  const [editing, setEditing] = useState(false)
  const manual = lead.source === 'manual'
  const phone = formatPhoneNumber(lead.callerPhone)
  const name = lead.callerName ?? phone
  const org = useQuery(organizationQuery)
  const createdOn = formatDate(
    lead.createdAt,
    org.data?.timezone ?? 'America/Toronto',
  )

  return (
    <>
      {/* Header: who, when, and the status switch. */}
      <header className="bg-card flex flex-col gap-5 rounded-xl border p-5 shadow-xs sm:p-6">
        <div className="flex items-start gap-4">
          <LeadAvatar lead={lead} className="size-12 text-sm" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="truncate text-2xl font-bold tracking-tight">
                {name}
              </h1>
              <LeadBadges {...lead} />
            </div>
            <p className="text-muted-foreground flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span className="flex items-center gap-1.5">
                {manual ? (
                  <User className="size-3.5" aria-hidden="true" />
                ) : (
                  <Phone className="size-3.5" aria-hidden="true" />
                )}
                {t.lead.source[lead.source]}
              </span>
              <span aria-hidden="true">·</span>
              <time dateTime={lead.createdAt}>
                {manual
                  ? t.lead.addedOn(createdOn)
                  : t.lead.receivedOn(createdOn)}
              </time>
            </p>
          </div>
        </div>
        <div className="border-t pt-5">
          <LeadStatusSelect leadId={lead.id} status={lead.status} />
        </div>
      </header>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        {/* Side column: first on phones (the call button matters most). */}
        <aside className="flex flex-col gap-4 lg:sticky lg:top-6 lg:col-start-2 lg:row-start-1">
          <Panel title={t.lead.contact} icon={Phone}>
            <p className="text-xl font-bold tracking-tight tabular-nums">
              {phone}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button asChild size="lg" className="h-11 gap-2">
                <a
                  href={telHref(lead.callerPhone)}
                  className="text-primary-foreground no-underline"
                >
                  <Phone className="size-4" />
                  {t.lead.call}
                </a>
              </Button>
              <Button
                asChild
                size="lg"
                variant="outline"
                className="h-11 gap-2"
              >
                <a
                  href={`sms:${lead.callerPhone}`}
                  className="text-foreground no-underline"
                >
                  <MessageSquare className="size-4" />
                  {t.lead.sms}
                </a>
              </Button>
            </div>
          </Panel>

          <Panel title={t.lead.info} icon={CalendarClock}>
            <dl className="flex flex-col gap-3 text-sm">
              <InfoRow label={t.lead.received}>
                {formatRelativeTime(new Date(lead.createdAt))}
              </InfoRow>
              <InfoRow label={t.lead.sourceLabel}>
                {t.lead.source[lead.source]}
              </InfoRow>
              {!manual && (
                <InfoRow label={t.lead.intakeLabel}>
                  {t.lead.intake[lead.intakeStatus]}
                </InfoRow>
              )}
            </dl>
          </Panel>

          <DeleteLeadDialog leadId={lead.id} />
        </aside>

        <div className="flex min-w-0 flex-col gap-6 lg:col-start-1 lg:row-start-1">
          {lead.fitIssue && !editing && <FitNotice lead={lead} />}
          {editing ? (
            <EditLead lead={lead} onClose={() => setEditing(false)} />
          ) : (
            <Panel
              title={t.lead.details}
              icon={Wrench}
              action={
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => setEditing(true)}
                >
                  <Pencil className="size-3.5" />
                  {t.lead.edit}
                </Button>
              }
            >
              {/* The job first, full width: it's what he reads before calling. */}
              <dl className="grid gap-3 sm:grid-cols-3">
                <DetailTile
                  icon={Wrench}
                  label={t.lead.job}
                  value={lead.jobDescription}
                  wide
                />
                <DetailTile
                  icon={User}
                  label={t.lead.name}
                  value={lead.callerName}
                />
                <DetailTile
                  icon={MapPin}
                  label={t.lead.area}
                  value={lead.address}
                />
                <DetailTile
                  icon={Clock}
                  label={t.lead.callback}
                  value={lead.callbackTime}
                />
                <DetailTile
                  icon={Gauge}
                  label={t.lead.urgencyLabel}
                  value={lead.urgency && t.lead.urgency[lead.urgency]}
                />
                <DetailTile
                  icon={Tag}
                  label={t.lead.service}
                  value={lead.serviceName}
                />
              </dl>
            </Panel>
          )}

          {lead.openQuestions.length > 0 && (
            <Panel title={t.lead.questions} icon={MessageCircleQuestion}>
              <p className="text-muted-foreground -mt-2 text-sm">
                {t.lead.questionsHint}
              </p>
              <ul className="flex flex-col gap-2">
                {lead.openQuestions.map((question) => (
                  <li
                    key={question}
                    className="bg-muted/50 rounded-lg px-3 py-2 text-sm font-medium"
                  >
                    {question}
                  </li>
                ))}
              </ul>
            </Panel>
          )}

          {lead.hasVoicemail && (
            <Panel
              title={t.lead.voicemail}
              icon={Voicemail}
              action={
                lead.voicemailDurationSeconds === null ? undefined : (
                  <span className="text-muted-foreground text-sm tabular-nums">
                    {t.lead.voicemailDuration(lead.voicemailDurationSeconds)}
                  </span>
                )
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
                <Transcript
                  original={lead.voicemailTranscript}
                  clean={lead.voicemailTranscriptClean}
                />
              )}
            </Panel>
          )}

          {/* A lead he added himself has no conversation. */}
          {!manual && (
            <Panel title={t.lead.conversation} icon={MessageSquare}>
              <Conversation messages={lead.messages} />
            </Panel>
          )}
        </div>
      </div>
    </>
  )
}

// The assistant flagged the job as maybe not his; he can take the flag off.
function FitNotice({ lead }: { lead: LeadResponse }) {
  const queryClient = useQueryClient()
  const clear = useMutation({
    mutationFn: () => updateLead(lead.id, { fitIssue: null }),
    onSuccess: async (updated) => {
      queryClient.setQueryData(leadQuery(lead.id).queryKey, updated)
      toast.success(t.lead.fitCleared)
      await queryClient.invalidateQueries({ queryKey: leadKeys.lists })
    },
    onError: () => toast.error(t.common.serverError),
  })
  if (!lead.fitIssue) return null
  return (
    <div className="border-warning/40 bg-warning-soft flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3">
      <TriangleAlert
        className="text-warning size-5 shrink-0"
        aria-hidden="true"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="text-sm font-semibold">{t.lead.fit[lead.fitIssue]}</p>
        <p className="text-muted-foreground text-sm">{t.lead.fitHint}</p>
      </div>
      <Button
        variant="outline"
        size="sm"
        disabled={clear.isPending}
        onClick={() => clear.mutate()}
      >
        {t.lead.fitClear}
      </Button>
    </div>
  )
}

function Panel({
  title,
  icon: Icon,
  action,
  children,
}: {
  title: string
  icon: typeof Phone
  action?: ReactNode
  children: ReactNode
}) {
  return (
    <section className="bg-card flex flex-col gap-4 rounded-xl border p-5 shadow-xs">
      <div className="flex min-h-8 items-center gap-2">
        <span className="bg-accent text-accent-foreground flex size-7 items-center justify-center rounded-lg">
          <Icon className="size-4" aria-hidden="true" />
        </span>
        <h2 className="flex-1 font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  )
}

function DetailTile({
  icon: Icon,
  label,
  value,
  wide = false,
}: {
  icon: typeof Phone
  label: string
  value: string | null
  wide?: boolean
}) {
  return (
    <div
      className={cn(
        'bg-muted/50 flex flex-col gap-1 rounded-lg p-3',
        wide && 'sm:col-span-3',
      )}
    >
      <dt className="text-muted-foreground flex items-center gap-1.5 text-xs font-medium tracking-wide uppercase">
        <Icon className="size-3.5" aria-hidden="true" />
        {label}
      </dt>
      <dd
        className={cn(
          'text-sm',
          value ? 'font-medium' : 'text-muted-foreground italic',
        )}
      >
        {value ?? t.lead.notGiven}
      </dd>
    </div>
  )
}

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  )
}

// SMS thread: the caller on the left, the assistant on the right.
function Conversation({ messages }: { messages: LeadResponse['messages'] }) {
  if (messages.length === 0) {
    return <p className="text-muted-foreground text-sm">{t.lead.noMessages}</p>
  }
  return (
    <ol className="flex flex-col gap-4">
      {messages.map((message, index) => {
        const inbound = message.direction === 'inbound'
        return (
          <li
            key={`${message.createdAt}-${index}`}
            className={cn(
              'flex items-end gap-2',
              !inbound && 'flex-row-reverse',
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                'flex size-7 shrink-0 items-center justify-center rounded-full',
                inbound
                  ? 'bg-muted text-muted-foreground'
                  : 'bg-accent text-accent-foreground',
              )}
            >
              {inbound ? (
                <User className="size-3.5" />
              ) : (
                <Bot className="size-3.5" />
              )}
            </span>
            <div
              className={cn(
                'flex max-w-[80%] flex-col gap-1',
                !inbound && 'items-end',
              )}
            >
              <span className="text-muted-foreground px-1 text-xs">
                {inbound ? t.lead.fromCaller : t.lead.fromAssistant} ·{' '}
                <time dateTime={message.createdAt}>
                  {formatRelativeTime(new Date(message.createdAt))}
                </time>
              </span>
              <p
                className={cn(
                  'rounded-2xl px-4 py-2.5 text-sm whitespace-pre-line',
                  inbound
                    ? 'bg-muted rounded-bl-md'
                    : 'bg-primary text-primary-foreground rounded-br-md',
                )}
              >
                {message.body}
              </p>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

function LeadSkeleton() {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className="h-40 rounded-xl" />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <Skeleton className="h-56 rounded-xl" />
        <Skeleton className="h-40 rounded-xl" />
      </div>
    </div>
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
    <Panel title={t.lead.editTitle} icon={Pencil}>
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
    </Panel>
  )
}
