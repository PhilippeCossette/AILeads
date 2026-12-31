import type { LeadListItem } from 'backend/src/contracts/lead'
import { Badge } from '#/components/ui/badge'
import { t } from '#/lib/i18n'

type Props = Pick<
  LeadListItem,
  | 'urgent'
  | 'urgency'
  | 'fitIssue'
  | 'flags'
  | 'safetyFlag'
  | 'intakeStatus'
  | 'hasVoicemail'
> & {
  // The lead page shows the voicemail player instead.
  showVoicemail?: boolean
}

export function LeadBadges({
  urgent,
  urgency,
  fitIssue,
  flags,
  safetyFlag,
  intakeStatus,
  hasVoicemail,
  showVoicemail = false,
}: Props) {
  return (
    <>
      {urgent && (
        <Badge variant="destructive">
          {urgency === 'emergency' ? t.lead.urgency.emergency : t.lead.urgent}
        </Badge>
      )}
      {safetyFlag && <Badge variant="destructive">⚠️ {t.lead.safety}</Badge>}
      {fitIssue && (
        <Badge
          variant="outline"
          className="border-warning/40 bg-warning-soft text-foreground"
        >
          {t.lead.fit[fitIssue]}
        </Badge>
      )}
      {flags.map((flag) => (
        <Badge
          key={flag}
          variant={flag === 'abusive' ? 'destructive' : 'outline'}
        >
          {t.lead.flags[flag]}
        </Badge>
      ))}
      {intakeStatus === 'in_progress' && (
        <Badge variant="secondary">{t.lead.inProgress}</Badge>
      )}
      {intakeStatus === 'abandoned' && (
        <Badge variant="outline">{t.lead.incomplete}</Badge>
      )}
      {showVoicemail && hasVoicemail && (
        <Badge variant="outline">{t.leads.voicemail}</Badge>
      )}
    </>
  )
}
