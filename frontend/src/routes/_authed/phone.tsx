import { useQuery } from '@tanstack/react-query'
import { Link, createFileRoute } from '@tanstack/react-router'
import { FormAlert } from '#/components/form/form-alert'
import { PageSection } from '#/components/page-section'
import { AlertPhoneForm } from '#/components/phone/alert-phone-form'
import { BusinessNumberTips } from '#/components/phone/business-number-tips'
import { ForwardingInstructions } from '#/components/phone/forwarding-instructions'
import { GreetingRecording } from '#/components/phone/greeting-recording'
import { ProvisionNumberForm } from '#/components/phone/provision-number-form'
import { VoicemailGreetingForm } from '#/components/phone/voicemail-greeting-form'
import { Skeleton } from '#/components/ui/skeleton'
import { t } from '#/lib/i18n'
import { formatPhoneNumber } from '#/lib/phone'
import { organizationQuery, phoneNumberQuery } from '#/lib/queries'

export const Route = createFileRoute('/_authed/phone')({
  head: () => ({
    meta: [{ title: `${t.phone.title} · ${t.common.appName}` }],
  }),
  component: PhonePage,
})

function PhonePage() {
  const settings = useQuery(phoneNumberQuery)
  const org = useQuery(organizationQuery)
  // Not chosen yet (businesses from before the choice existed) = forwarding.
  const businessNumber = org.data?.phoneSetup === 'business_number'

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
        {t.phone.title}
      </h1>

      {settings.isPending || org.isPending ? (
        <div className="flex flex-col gap-4">
          <Skeleton className="h-40 rounded-xl" />
          <Skeleton className="h-40 rounded-xl" />
        </div>
      ) : settings.isError || org.isError ? (
        <FormAlert>{t.phone.loadError}</FormAlert>
      ) : !settings.data.phoneNumber ? (
        <PageSection
          title={
            businessNumber
              ? t.phone.businessNumberSection
              : t.phone.numberSection
          }
        >
          <p className="text-muted-foreground text-sm">
            {businessNumber ? t.phone.businessIntro : t.phone.intro}
          </p>
          <ProvisionNumberForm />
        </PageSection>
      ) : (
        <>
          {businessNumber ? (
            <PageSection title={t.phone.businessNumberSection}>
              <BusinessNumberTips e164={settings.data.phoneNumber.e164} />
              <SetupLink />
            </PageSection>
          ) : (
            <PageSection title={t.phone.numberSection}>
              <p className="text-muted-foreground text-sm">{t.phone.intro}</p>
              <p>
                <span className="text-muted-foreground block text-sm">
                  {t.phone.yourNumber}
                </span>
                <span className="text-2xl font-bold tabular-nums">
                  {formatPhoneNumber(settings.data.phoneNumber.e164)}
                </span>
              </p>
              <SetupLink />
            </PageSection>
          )}

          <PageSection
            title={t.phone.alertSection}
            description={t.phone.alertDescription}
          >
            <AlertPhoneForm alertPhone={settings.data.alertPhone} />
          </PageSection>

          {!businessNumber && (
            <PageSection title={t.phone.forwardingSection}>
              <ForwardingInstructions e164={settings.data.phoneNumber.e164} />
            </PageSection>
          )}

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

function SetupLink() {
  return (
    <Link to="/settings" className="self-start text-sm font-medium">
      {t.phone.changeSetup}
    </Link>
  )
}
