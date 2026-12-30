import type { LeadListItem } from 'backend/src/contracts/lead'
import { Badge } from '#/components/ui/badge'
import { t } from '#/lib/i18n'

type Props = Pick<
  LeadListItem,
  'urgent' | 'safetyFlag' | 'intakeStatus' | 'hasVoicemail'
> & {
  // The lead page shows the voicemail player instead.
  showVoicemail?: boolean
}

export function LeadBadges({
  urgent,
  safetyFlag,
  intakeStatus,
  hasVoicemail,
  showVoicemail = false,
}: Props) {
  return (
    <>
      {urgent && <Badge variant="destructive">{t.lead.urgent}</Badge>}
      {safetyFlag && <Badge variant="destructive">⚠️ {t.lead.safety}</Badge>}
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
