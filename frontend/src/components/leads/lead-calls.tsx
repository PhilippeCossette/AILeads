import type { LeadCall } from 'backend/src/contracts/lead'
import { PageSection } from '#/components/page-section'
import { Transcript } from '#/components/leads/transcript'
import { leadCallRecordingUrl } from '#/lib/api'
import { t } from '#/lib/i18n'

const dateFormat = new Intl.DateTimeFormat('fr-CA', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'America/Toronto',
})

// The calls he answered, with the recording when the caller accepted it.
export function LeadCalls({
  leadId,
  calls,
}: {
  leadId: string
  calls: LeadCall[]
}) {
  if (calls.length === 0) return null
  return (
    <PageSection title={t.lead.calls}>
      <ul className="flex flex-col gap-6">
        {calls.map((call) => (
          <li key={call.id} className="flex flex-col gap-3">
            <p className="text-muted-foreground text-sm">
              {dateFormat.format(new Date(call.createdAt))}
            </p>
            {call.hasRecording && (
              <audio
                controls
                preload="none"
                src={leadCallRecordingUrl(leadId, call.id)}
                className="w-full"
              />
            )}
            {call.transcript ? (
              <Transcript text={call.transcript} />
            ) : (
              <p className="text-muted-foreground text-sm">
                {t.lead.callWithoutRecording}
              </p>
            )}
          </li>
        ))}
      </ul>
    </PageSection>
  )
}
