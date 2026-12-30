import { useQuery } from '@tanstack/react-query'
import { createFileRoute } from '@tanstack/react-router'
import { FormAlert } from '#/components/form/form-alert'
import { PageSection } from '#/components/page-section'
import { AlertPhoneForm } from '#/components/phone/alert-phone-form'
import { ForwardingInstructions } from '#/components/phone/forwarding-instructions'
import { GreetingRecording } from '#/components/phone/greeting-recording'
import { ProvisionNumberForm } from '#/components/phone/provision-number-form'
import { VoicemailGreetingForm } from '#/components/phone/voicemail-greeting-form'
import { t } from '#/lib/i18n'
import { formatPhoneNumber } from '#/lib/phone'
import { phoneNumberQuery } from '#/lib/queries'

export const Route = createFileRoute('/_authed/phone')({
  head: () => ({
    meta: [{ title: `${t.phone.title} · ${t.common.appName}` }],
  }),
  component: PhonePage,
})

function PhonePage() {
  const settings = useQuery(phoneNumberQuery)

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">{t.phone.title}</h1>

      {settings.isPending ? (
        <p className="text-sm">{t.common.loading}</p>
      ) : settings.isError ? (
        <FormAlert>{t.phone.loadError}</FormAlert>
      ) : !settings.data.phoneNumber ? (
        <PageSection title={t.phone.numberSection}>
          <p className="text-muted-foreground text-sm">{t.phone.intro}</p>
          <ProvisionNumberForm />
        </PageSection>
      ) : (
        <>
          <PageSection title={t.phone.numberSection}>
            <p className="text-muted-foreground text-sm">{t.phone.intro}</p>
            <p>
              <span className="text-muted-foreground block text-sm">
                {t.phone.yourNumber}
              </span>
              <span className="text-2xl font-bold">
                {formatPhoneNumber(settings.data.phoneNumber.e164)}
              </span>
            </p>
          </PageSection>

          <PageSection
            title={t.phone.alertSection}
            description={t.phone.alertDescription}
          >
            <AlertPhoneForm alertPhone={settings.data.alertPhone} />
          </PageSection>

          <PageSection title={t.phone.forwardingSection}>
            <ForwardingInstructions e164={settings.data.phoneNumber.e164} />
          </PageSection>

          <PageSection
            title={t.phone.greetingSection}
            description={t.phone.greetingDescription}
          >
            <GreetingRecording
              recordingId={settings.data.greetingRecordingId}
            />
            {/* His recording replaces the typed text. */}
            {settings.data.greetingRecordingId === null && (
              <div className="flex flex-col gap-3 border-t pt-4">
                <h3 className="font-medium">{t.phone.builtInVoice}</h3>
                <VoicemailGreetingForm
                  voicemailGreeting={settings.data.voicemailGreeting}
                  defaultVoicemailGreeting={
                    settings.data.defaultVoicemailGreeting
                  }
                />
              </div>
            )}
          </PageSection>
        </>
      )}
    </div>
  )
}
