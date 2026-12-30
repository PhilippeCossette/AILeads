// Every fixed text sent by SMS or read on the phone, in Quebec French.
// Kept here (not inline) so English can be added later.
import { formatPhone } from '../phone.js'

type Business = { businessName: string }

export type SummaryLead = {
  callerPhone: string
  callerName: string | null
  address: string | null
  jobDescription: string | null
  callbackTime: string | null
  urgent: boolean
  safetyFlag: boolean
  intakeStatus: 'in_progress' | 'completed' | 'abandoned'
}

const NOT_GIVEN = 'non précisé'

export const smsFr = {
  // Fixed wording (not editable by the user): it asks for consent.
  recordingNotice: ({ businessName }: Business) =>
    `Bonjour, vous avez joint ${businessName}. Cet appel peut être enregistré et analysé par un système automatisé pour traiter votre demande. Pour refuser l'enregistrement, appuyez sur le 9.`,

  defaultVoicemailGreeting: ({ businessName }: Business) =>
    `${businessName} n'a pas pu répondre à votre appel. Après le bip, dites votre nom, votre adresse et décrivez les travaux dont vous avez besoin. Nous vous enverrons ensuite un texto.`,

  // The caller refused the recording, so there is no voicemail either.
  missedWithoutVoicemail: ({ businessName }: Business) =>
    `${businessName} n'a pas pu répondre à votre appel. Nous vous enverrons un texto pour prendre les détails de votre demande. Merci, au revoir.`,

  // Hidden caller ID: we can't text back.
  missedHiddenNumber: ({ businessName }: Business) =>
    `${businessName} n'a pas pu répondre à votre appel. Comme votre numéro est masqué, nous ne pouvons pas vous texter. Veuillez rappeler en affichant votre numéro. Merci, au revoir.`,

  firstMessage: ({ businessName }: Business) =>
    `Bonjour, ici l'assistant automatisé de ${businessName}. Nous n'avons pas pu répondre à votre appel. Je peux prendre les détails de votre demande par texto : quel est votre nom et de quoi avez-vous besoin? Répondez ARRÊT pour ne plus recevoir de messages.`,

  // Added before the first AI reply when the caller texted without calling.
  aiNotice: ({ businessName }: Business) =>
    `Ici l'assistant automatisé de ${businessName} (répondez ARRÊT pour ne plus recevoir de messages).`,

  emergencyPrefix: "S'il s'agit d'une urgence, appelez le 911 immédiatement.",

  optOutConfirmation: ({ businessName }: Business) =>
    `Vous ne recevrez plus de messages de ${businessName}.`,

  closing: ({ businessName }: Business) =>
    `Merci! Votre demande a été transmise à ${businessName}, qui vous rappellera dès que possible.`,

  alreadyForwarded: ({ businessName }: Business) =>
    `Votre message a été transmis à ${businessName}.`,

  aiFallback: ({ businessName }: Business) =>
    `Merci, votre message a bien été reçu. ${businessName} vous rappellera dès que possible.`,

  verificationCode: (code: string) =>
    `Votre code de vérification : ${code}. Il expire dans 10 minutes.`,

  leadSummary: (lead: SummaryLead, leadUrl: string | null) => {
    const flags = [
      lead.urgent ? 'URGENT' : null,
      lead.safetyFlag ? '⚠️ 911 mentionné' : null,
    ].filter(Boolean)
    const title =
      lead.intakeStatus === 'abandoned'
        ? 'Nouvelle demande (incomplète)'
        : 'Nouvelle demande'
    return [
      flags.length > 0 ? `${title} — ${flags.join(' ')}` : title,
      `Nom : ${lead.callerName ?? NOT_GIVEN} · Secteur : ${lead.address ?? NOT_GIVEN}`,
      `Travaux : ${lead.jobDescription ?? NOT_GIVEN}`,
      `Rappel : ${lead.callbackTime ?? NOT_GIVEN}`,
      `Tél. : ${formatPhone(lead.callerPhone)}`,
      leadUrl ? `Message vocal : ${leadUrl}` : null,
    ]
      .filter((line) => line !== null)
      .join('\n')
  },

  newVoicemail: (callerPhone: string, leadUrl: string) =>
    `Nouveau message vocal de ${formatPhone(callerPhone)} : ${leadUrl}`,
}
